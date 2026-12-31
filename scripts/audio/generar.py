"""Genera los audios de contenido/voces.json con Kokoro (licencia Apache 2.0).

Uso: python -X utf8 scripts/audio/generar.py CARPETA_MODELO FFMPEG [--fonemas CARPETA]
Requiere: pip install kokoro-onnx, y en CARPETA_MODELO los archivos
kokoro-v1.0.onnx y voices-v1.0.bin publicados por kokoro-onnx.

Las frases y palabras van a public/audio/. Con --fonemas crea tres versiones de
cada fonema en CARPETA para que una persona elija; ninguna se aprueba sola.
"""
import io
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

modelo, ffmpeg = Path(sys.argv[1]), sys.argv[2]
kokoro = Kokoro(str(modelo / "kokoro-v1.0.onnx"), str(modelo / "voices-v1.0.bin"))
# Uso opcional: --solo palabra|frase
VOZ, IDIOMA, HZ = "ef_dora", "es-419", 24000
CUADRO = HZ // 100


def decir(texto, velocidad, **mas):
    return kokoro.create(texto, VOZ, velocidad, IDIOMA, trim=False, **mas)[0]


def energia(x):
    return np.array([np.sqrt((x[i:i + CUADRO] ** 2).mean()) for i in range(0, len(x) - CUADRO, CUADRO)])


def recortar(x, umbral=0.008, margen=0.04):
    fuerte = np.flatnonzero(energia(x) > umbral)
    m = int(margen * HZ)
    return x[max(0, fuerte[0] * CUADRO - m): (fuerte[-1] + 1) * CUADRO + m]


def palabra(texto):
    """Las palabras sueltas salen poco claras: se dicen en una frase y se recorta el final."""
    for frase in ("Escucha bien esta palabra... {}", "Ahora repite conmigo... {}", "La palabra es: {}"):
        for velocidad in (0.8, 0.75, 0.85, 0.7):
            x = recortar(decir(frase.format(texto.lower()), velocidad, clause_pause=0.3))
            e = energia(x)
            desde = len(e) // 3
            a, b = tramo_mas_largo(e[desde:] < 0.01)
            corte = recortar(x[(desde + b - 2) * CUADRO:]) if b - a >= 7 else x
            if 0.42 <= len(corte) / HZ <= 1.0:
                return corte
    raise SystemExit(f"no se pudo separar «{texto}»")


def centros(x):
    """Centro del espectro (Hz) por cuadro: separa vocales, nasales y ruido de aire."""
    n = 2 * CUADRO
    frec = np.fft.rfftfreq(1024, 1 / HZ)
    salida = []
    for i in range(0, len(x) - n, CUADRO):
        esp = np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n), 1024)) ** 2
        salida.append((esp * frec).sum() / max(esp.sum(), 1e-9))
    return np.array(salida)


def tramo_mas_largo(marcas):
    mejor, inicio = (0, 0), None
    for i, m in enumerate([*marcas, False]):
        if m and inicio is None:
            inicio = i
        elif not m and inicio is not None:
            if i - inicio > mejor[1] - mejor[0]:
                mejor = (inicio, i)
            inicio = None
    return mejor


def cortar(x, a, b, orilla=2):
    return x[(a + orilla) * CUADRO: max(a + orilla + 4, b - orilla) * CUADRO]


def alargar_aire(x, seg):
    """Extiende /s/ superponiendo trozos al azar del mismo ruido."""
    azar = np.random.default_rng(7)
    n = min(len(x), int(0.04 * HZ))
    ventana = np.hanning(n)
    y = np.zeros(int(seg * HZ) + n)
    for i in range(0, len(y) - n, n // 2):
        j = azar.integers(0, len(x) - n + 1)
        y[i:i + n] += x[j:j + n] * ventana
    return y


def alargar_voz(x, seg):
    """Extiende un sonido con voz repitiendo su centro, alineado a la vibración."""
    y = x.copy()
    n = int(0.02 * HZ)
    base = x[len(x) // 5: len(x) * 4 // 5]
    while len(y) < seg * HZ and len(base) > 3 * n:
        cola = y[-n:]
        parecido = [np.dot(cola, base[j:j + n]) / (np.linalg.norm(base[j:j + n]) + 1e-9)
                    for j in range(0, len(base) // 2)]
        j = int(np.argmax(parecido))
        t = np.linspace(0, 1, n)
        union = cola * (1 - t) + base[j:j + n] * t
        y = np.concatenate([y[:-n], union, base[j + n:]])
    return y[: int(seg * HZ)] if len(y) > seg * HZ else y


def candidatos(ipa):
    for nombre, velocidad in (("A", 0.7), ("B", 0.62), ("C", 0.85)):
        if ipa in "aeiou":
            x = decir(f"ˈ{ipa}ː.", velocidad, is_phonemes=True)
            e = energia(x)
            pico = int(np.argmax(e))
            a = b = pico
            while a > 0 and e[a - 1] > 0.6 * e[pico]:
                a -= 1
            while b < len(e) - 1 and e[b + 1] > 0.45 * e[pico]:
                b += 1
            yield nombre, alargar_voz(cortar(x, a, b + 1, 1), 0.35)
        elif ipa == "s":
            vocal = {"A": "a", "B": "e", "C": "i"}[nombre]
            x = decir(f"ˈ{vocal}sːːː{vocal}.", velocidad, is_phonemes=True)
            a, b = tramo_mas_largo(centros(x) > 5000)
            yield nombre, alargar_aire(cortar(x, a, b, 1), 0.55)
        elif ipa == "p":
            # Silencio, explosión y apenas el inicio de la vocal: no se puede sostener.
            x = decir("ˈapˈa.", 0.7, is_phonemes=True)
            e = energia(x)
            medio = range(len(e) // 5, len(e) * 3 // 4)
            hueco = min(medio, key=lambda i: e[i])
            golpe = next(i for i in range(hueco, len(e)) if e[i] > 3 * e[hueco] + 0.004)
            ms = {"A": 45, "B": 70, "C": 95}[nombre]
            yield nombre, x[max(0, golpe - 1) * CUADRO:][: int(ms / 1000 * HZ)]
        else:
            vocal = {"A": "a", "B": "a", "C": "e"}[nombre]
            x = decir(f"ˈ{vocal}{ipa}ːːː{vocal}.", velocidad, is_phonemes=True)
            e, c = energia(x), centros(x)[: len(energia(x))]
            e = e[: len(c)]
            vocal1 = int(np.argmax(e[: len(e) // 2]))
            zona = np.arange(len(c)) > vocal1
            a, b = tramo_mas_largo(zona & (c < 560) & (e > 0.012))
            yield nombre, alargar_voz(cortar(x, a, b), 0.5)


def guardar(x, destino, volumen=0.8):
    n = min(int(0.015 * HZ), len(x) // 3)
    x = x.astype(np.float64).copy()
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    x = x / max(1e-6, np.abs(x).max()) * volumen
    x = np.concatenate([np.zeros(int(0.04 * HZ)), x, np.zeros(int(0.08 * HZ))])
    mem = io.BytesIO()
    with wave.open(mem, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(HZ)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    destino.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [ffmpeg, "-y", "-loglevel", "error", "-i", "pipe:0", "-c:a", "libopus", "-b:a", "40k",
         "-map_metadata", "-1", "-fflags", "+bitexact", str(destino)],
        input=mem.getvalue(), check=True)


voces = json.loads(Path("contenido/voces.json").read_text(encoding="utf-8"))["voces"]
if "--fonemas" in sys.argv:
    carpeta = Path(sys.argv[sys.argv.index("--fonemas") + 1])
    for v in (v for v in voces if v["tipo"] == "fonema"):
        for nombre, x in candidatos(v["ipa"]):
            guardar(x, carpeta / f"{v['id']}-{nombre}.ogg")
            print(v["id"], nombre, f"{len(x) / HZ * 1000:.0f} ms, centro {np.median(centros(x)) if len(x) > 3 * CUADRO else 0:.0f} Hz")
else:
    solo = sys.argv[sys.argv.index("--solo") + 1] if "--solo" in sys.argv else None
    for v in voces:
        if solo and v["tipo"] != solo:
            continue
        if v["tipo"] == "palabra":
            guardar(palabra(v["texto"]), Path("public/audio") / f"{v['id']}.ogg")
        elif v["tipo"] == "frase":
            guardar(recortar(decir(v["texto"], 0.88)), Path("public/audio") / f"{v['id']}.ogg")
    print("Frases y palabras listas")
