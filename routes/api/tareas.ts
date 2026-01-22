import { Handlers } from "$fresh/server.ts";
import { getCollections } from "../../utils/db.ts";
import { ObjectId } from "mongodb";

async function registrarLog(base: string, incidenciaId: string, accion: string) {
  await fetch(`${base}/api/audit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      incidenciaId,
      usuario: "System",
      accion,
    }),
  });
}

export const handler: Handlers = {
  async GET(req) {
    const { tareas, incidencias } = await getCollections();
    const url = new URL(req.url);
    const incidenciaId = url.searchParams.get("incidenciaId");

    if (!incidenciaId) {
      return new Response(JSON.stringify([]));
    }

    const lista = await tareas
      .find({ incidenciaId: new ObjectId(incidenciaId) })
      .toArray();

    const normalizadas = lista.map((t) => ({
      ...t,
      _id: t._id.toString(),
    }));

    return new Response(JSON.stringify(normalizadas), {
      headers: { "Content-Type": "application/json" },
    });
  },

  async POST(req) {
    const { tareas, incidencias } = await getCollections();
    const base = new URL(req.url).origin;
    const { incidenciaId, titulo, descripcion } = await req.json();

    const nueva = {
      incidenciaId: new ObjectId(incidenciaId),
      titulo,
      descripcion,
      completada: false,
      fecha_creacion: new Date(),
    };

    await tareas.insertOne(nueva);

    await registrarLog(base, incidenciaId, `Tarea creada: ${titulo}`);

    await incidencias.updateOne(
      { _id: new ObjectId(incidenciaId) },
      { $set: { estado: "en curso" } },
    );

    await registrarLog(base, incidenciaId, `Estado cambiado a 'en curso'`);

    return new Response(JSON.stringify({ ok: true }));
  },

  async PUT(req) {
    const { tareas, incidencias } = await getCollections();
    const base = new URL(req.url).origin;
    const { tareaId, completada } = await req.json();

    const tarea = await tareas.findOne({ _id: new ObjectId(tareaId) });

    if (!tarea) {
      return new Response(JSON.stringify({ error: "Tarea no encontrada" }), {
        status: 404,
      });
    }

    await tareas.updateOne(
      { _id: new ObjectId(tareaId) },
      {
        $set: {
          completada,
          fecha_completada: completada ? new Date() : undefined,
        },
      },
    );

    const incidenciaId = tarea.incidenciaId.toString();

    await registrarLog(base, 
      incidenciaId,
      completada
        ? `Tarea completada: ${tarea.titulo}`
        : `Tarea marcada pendiente: ${tarea.titulo}`
    );

    const total = await tareas.countDocuments({ incidenciaId: tarea.incidenciaId });
    const hechas = await tareas.countDocuments({
      incidenciaId: tarea.incidenciaId,
      completada: true,
    });

    let nuevoEstado = "en curso";
    if (total > 0 && total === hechas) nuevoEstado = "cerrada";

    await incidencias.updateOne(
      { _id: tarea.incidenciaId },
      {
        $set: {
          estado: nuevoEstado,
          ...(nuevoEstado === "cerrada" ? { fecha_cierre: new Date() } : {}),
        },
      },
    );

    await registrarLog(base, incidenciaId, `Estado cambiado a '${nuevoEstado}'`);

    return new Response(JSON.stringify({ ok: true }));
  },
};
