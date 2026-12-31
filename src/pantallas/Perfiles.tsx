import { useVoz } from "../audio/useVoz.ts";
import { avatares, Boton, BotonRepetir, Miau } from "../componentes/Piezas.tsx";
import { publico } from "../contenido.ts";
import type { PerfilId } from "../dominio/tipos.ts";

export function Perfiles(p: {
  alElegir: (perfil: PerfilId) => void;
  alAbrirAdultos: () => void;
  sinConexionLista: boolean;
}) {
  const { sonando, repetir } = useVoz(["bienvenida"]);
  return (
    <main className="pantalla perfiles">
      <header>
        <button type="button" className="adultos-puerta" onClick={p.alAbrirAdultos}>
          Adultos
          <small>
            {p.sinConexionLista ? "✓ Lista sin internet" : "Guardando para usar sin internet…"}
          </small>
        </button>
        <BotonRepetir alTocar={repetir} />
      </header>
      <section className="centro">
        <Miau pose="saludando" />
        <div className="avatares">
          {(Object.keys(avatares) as PerfilId[]).map((id) => (
            <Boton
              key={id}
              nombre={avatares[id].nombre}
              clase={`avatar ${id} ${sonando >= 0 ? "nombrada" : ""}`}
              alTocar={() => p.alElegir(id)}
            >
              <img src={publico(avatares[id].imagen)} alt="" draggable={false} />
            </Boton>
          ))}
        </div>
      </section>
    </main>
  );
}
