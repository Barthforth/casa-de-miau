"""Genera los audios de contenido/voces.json con Kokoro (licencia Apache 2.0).

Uso: python -X utf8 scripts/audio/generar.py CARPETA_MODELO FFMPEG [--fonemas CARPETA]
Requiere: pip install kokoro-onnx pyworld, y en CARPETA_MODELO los archivos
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
import pyworld
from kokoro_onnx import Kokoro

modelo, ffmpeg = Path(sys.argv[1]), sys.argv[2]
kokoro = Kokoro(str(modelo / "kokoro-v1.0.onnx"), str(modelo / "voices-v1.0.bin"))
VOZ, IDIOMA, HZ = "ef_dora", "es-419", 24000
CUADRO = HZ // 100


def decir(texto, velocidad, voz=VOZ, **mas):
    return kokoro.create(texto, voz, velocidad, IDIOMA, trim=False, **mas)[0]


def energia(x):
    return np.array([np.sqrt((x[i:i + CUADRO] ** 2).mean()) for i in range(0, len(x) - CUADRO, CUADRO)])


def recortar(x, umbral=0.008, margen=0.04):
    fuerte = np.flatnonzero(energia(x) > umbral)
    m = int(margen * HZ)
    return x[max(0, fuerte[0] * CUADRO - m): (fuerte[-1] + 1) * CUADRO + m]


def palabra(texto, minimo=0.42, guion=None, velocidad=None):
    """Las palabras sueltas salen poco claras: se dicen en una frase y se recorta el final."""
    guiones = ("Escucha bien esta palabra... {}", "Ahora repite conmigo... {}", "La palabra es: {}")
    for frase in (guion,) if guion else guiones:
        for v in (velocidad,) if velocidad else (0.8, 0.75, 0.85, 0.7):
            x = recortar(decir(frase.format(texto.lower()), v, clause_pause=0.3))
            e = energia(x)
            desde = len(e) // 3
            a, b = tramo_mas_largo(e[desde:] < 0.01)
            corte = recortar(x[(desde + b - 2) * CUADRO:]) if b - a >= 7 else x
            if minimo <= len(corte) / HZ <= 1.0:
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


# Palabras de donde sale cada sonido, para ofrecer tres versiones.
ORIGEN = {
    "a": ("Abeja.", "Avión.", "Agua."), "e": ("Enero.", "Elote.", "Eso."),
    "i": ("Isla.", "Iguana.", "Imán."), "o": ("Oso.", "Olla.", "Ojo."),
    "u": ("Uva.", "Uno.", "Uña."), "m": ("Mesa.", "Mano.", "Mono."),
    "s": ("Sol.", "Sapo.", "Suma."), "l": ("Luna.", "Lobo.", "Lana."),
}
MS = 5  # duración de cada cuadro del analizador


def analizar(texto):
    """Separa la voz en tono, timbre y aire, y ubica el sonido inicial de la palabra."""
    x = palabra(texto).astype(np.float64)
    f0, t = pyworld.harvest(x, HZ, frame_period=MS)
    timbre = pyworld.cheaptrick(x, f0, t, HZ)
    aire = pyworld.d4c(x, f0, t, HZ)
    db = 10 * np.log10(timbre + 1e-12)
    frec = np.linspace(0, HZ / 2, db.shape[1])
    nivel = db[:, (frec > 80) & (frec < 8000)].mean(1)
    inicio = int(np.flatnonzero(nivel > nivel.max() - 32)[0])
    cambio = np.zeros(len(db))
    for i in range(4, len(db) - 4):
        salto = db[i + 1:i + 5].mean(0) - db[i - 4:i].mean(0)
        cambio[i] = np.sqrt((salto[: db.shape[1] * 2 // 3] ** 2).mean())
    desde = inicio + 60 // MS
    fin = desde + int(np.argmax(cambio[desde: inicio + 155 // MS]))
    return f0, timbre, aire, inicio + 25 // MS, fin - 15 // MS


def vaiven(a, b, n):
    """Recorre ida y vuelta, despacio, los cuadros estables: así no suena a repetición."""
    fase = np.linspace(0, max(1, round(n * MS / 450)), n)
    return a + (b - 1 - a) * (0.5 - 0.5 * np.cos(np.pi * fase))


def tomar(matriz, posicion):
    i = np.floor(posicion).astype(int)
    j = np.minimum(i + 1, len(matriz) - 1)
    p = (posicion - i)[:, None]
    return np.exp((1 - p) * np.log(matriz[i] + 1e-16) + p * np.log(matriz[j] + 1e-16))


def sonido(texto, seg, con_voz=True):
    """El sonido inicial de una palabra real, sostenido con tono y volumen naturales."""
    _, timbre, aire, a, b = analizar(texto)
    n = int(seg * 1000 / MS)
    pos = vaiven(a, b, n)
    azar = np.random.default_rng(3)
    temblor = np.convolve(azar.normal(0, 1, n + 24), np.hanning(25) / np.hanning(25).sum(), "valid")
    t = np.linspace(0, 1, n)
    f0 = (176 + 10 * np.sin(np.pi * t) - 14 * t) * (1 + 0.012 * temblor) if con_voz else np.zeros(n)
    x = pyworld.synthesize(np.ascontiguousarray(f0), tomar(timbre, pos), tomar(aire, pos), HZ, MS)
    t = np.linspace(0, 1, len(x))
    return x * np.minimum(1, t * seg / 0.09) ** 0.7 * np.minimum(1, (1 - t) * seg / 0.22)


def alargada(texto, seg=0.75, con_voz=True):
    """La palabra completa con su primer sonido estirado: «lllluna»."""
    f0, timbre, aire, a, b = analizar(texto)
    n = int(seg * 1000 / MS)
    pos = np.concatenate([np.arange(a), np.linspace(a, b - 1, n), np.arange(b, len(f0))])
    entero = np.round(pos).astype(int)
    tono = f0[entero]
    if con_voz:
        medio = np.median(f0[a:b + 10][f0[a:b + 10] > 0])
        tono[a:a + n] = np.linspace(medio * 1.04, medio, n)
    timbre = tomar(timbre, pos)
    # Al inicio, /l/ y /m/ suenan bajito: se acercan al volumen de la vocal.
    energia_db = 10 * np.log10(timbre.sum(1) + 1e-12)
    falta = np.clip(np.max(energia_db) - 7 - np.median(energia_db[a:a + n]), 0, 14)
    subir = np.zeros(len(pos))
    subir[a:a + n] = falta
    subir = np.convolve(np.pad(subir, 6, "edge"), np.ones(13) / 13, "valid")
    timbre = timbre * 10 ** (subir[:, None] / 10)
    return pyworld.synthesize(np.ascontiguousarray(tono), np.ascontiguousarray(timbre),
                              tomar(aire, pos), HZ, MS)


def soplo_p(fonemas, susurro=0, vocal=0):
    """/p/ soplada de una voz real: golpe de labios y aire, hasta donde empieza la vocal.

    La voz en español casi no sopla la /p/ y aislada suena a golpe seco; «af_heart»
    sí la sopla. Después se puede añadir la vocal susurrada o apenas insinuada (ms).
    """
    x = decir(fonemas, 0.6, voz="af_heart", is_phonemes=True).astype(np.float64)
    m = HZ // 1000
    paso = MS * m
    e = np.array([np.sqrt((x[k:k + paso] ** 2).mean()) for k in range(0, len(x) - paso, paso)])
    f0, t = pyworld.harvest(x, HZ, frame_period=MS)
    mejor = (0, 0)
    for k in range(1, len(e)):
        if e[k] > 0.006 >= e[k - 1] and f0[k] == 0:
            fin = k
            while fin < len(e) and f0[fin] == 0 and e[fin] > 0.003:
                fin += 1
            if fin - k > mejor[1] - mejor[0]:
                mejor = (k, fin)
    a, b = mejor
    p = x[max(0, a * paso - 2 * m):b * paso].copy()
    print("  soplo natural:", (b - a) * MS, "ms")
    if susurro:
        n = susurro // MS
        timbre = pyworld.cheaptrick(x, f0, t, HZ)[b + 2:b + 2 + n].copy()
        cola = pyworld.synthesize(np.zeros(n), np.ascontiguousarray(timbre), np.ones_like(timbre), HZ, MS)
        fuerza = np.sqrt((p[-20 * m:] ** 2).mean()) / np.sqrt((cola[:20 * m] ** 2).mean())
        cola = cola * fuerza * np.linspace(1, 0, len(cola)) ** 1.5
    elif vocal:
        cola = x[b * paso:b * paso + vocal * m] * np.linspace(1, 0, vocal * m) ** 2 * 0.6
    else:
        p[-30 * m:] *= np.linspace(1, 0, 30 * m)
        return p
    cruce = 8 * m
    p[-cruce:] = p[-cruce:] * np.linspace(1, 0, cruce) + cola[:cruce] * np.linspace(0, 1, cruce)
    return np.concatenate([p, cola[cruce:]])


def candidatos(ipa):
    if ipa == "p":
        # Se rechazaron A, B y C (sin explosión) y D, E y F (golpes secos, sin aire).
        yield "G", soplo_p("ʌpʰ, ʌpʰ.")
        yield "H", soplo_p("ə pˈʌ.", susurro=130)
        yield "I", soplo_p("ə pˈʌ.", vocal=55)
        return
    for nombre, texto in zip("ABC", ORIGEN[ipa]):
        yield nombre, sonido(texto, 0.75 if ipa in "aeiou" else 1.2, ipa != "s")


def guardar(x, destino, volumen=0.8, entrada=0.015):
    n = min(int(0.015 * HZ), len(x) // 3)
    x = x.astype(np.float64).copy()
    m = min(int(entrada * HZ), n)
    x[:m] *= np.linspace(0, 1, m)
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
    solo = sys.argv[sys.argv.index("--solo") + 1] if "--solo" in sys.argv else ""
    for v in (v for v in voces if v["tipo"] == "fonema" and v["id"].startswith(solo)):
        for nombre, x in candidatos(v["ipa"]):
            # Una entrada gradual borraría la explosión de /p/.
            guardar(x, carpeta / f"{v['id']}-{nombre}.ogg", entrada=0.001 if v["ipa"] == "p" else 0.015)
            print(v["id"], nombre, f"{len(x) / HZ * 1000:.0f} ms, centro {np.median(centros(x)) if len(x) > 3 * CUADRO else 0:.0f} Hz")
else:
    # --faltan genera solo los audios que no existen.
    # --solo filtra por tipo o por el principio del ID: --solo num-
    solo = sys.argv[sys.argv.index("--solo") + 1] if "--solo" in sys.argv else None
    for v in voces:
        if solo and v["tipo"] != solo and not v["id"].startswith(solo):
            continue
        if "--faltan" in sys.argv and (Path("public/audio") / f"{v['id']}.ogg").exists():
            continue
        if v["tipo"] in ("palabra", "silaba"):
            guardar(palabra(v["texto"], 0.42 if v["tipo"] == "palabra" else 0.25, v.get("guion"),
                            v.get("velocidad")), Path("public/audio") / f"{v['id']}.ogg")
        elif v["tipo"] == "frase":
            guardar(recortar(decir(v["texto"], v.get("velocidad", 0.88))), Path("public/audio") / f"{v['id']}.ogg")
        elif v["tipo"] == "alargada":
            guardar(alargada(v["palabra"], con_voz=not v["palabra"].startswith("S")),
                    Path("public/audio") / f"{v['id']}.ogg")
    print("Frases y palabras listas")
