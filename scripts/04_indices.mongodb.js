// 04. Índices para las consultas analíticas de Eventify.
// Ejecutar después de crear y poblar las colecciones (archivos 01 y 02).
// Este archivo no elimina ni modifica documentos.

use("eventify_db");

// Índice para buscar las órdenes de cada usuario según su estado.
db.ordenes_compra.createIndex(
    { usuario_id: 1, estado: 1 },
    { name: "idx_ordenes_usuario_estado" }
);

// Índice para relacionar las órdenes con cada evento.
db.ordenes_compra.createIndex(
    { evento_id: 1, estado: 1 },
    { name: "idx_ordenes_evento_estado" }
);

// Índice para buscar eventos programados por ciudad y fecha.
db.eventos.createIndex(
    { estado: 1, "recinto.ciudad": 1, fecha_evento: 1 },
    { name: "idx_eventos_estado_ciudad_fecha" }
);

// Devuelve las cifras principales de una consulta explain.
function resumir(resultado) {
    return {
        plan: resultado.queryPlanner.winningPlan,
        resultados: resultado.executionStats.nReturned,
        documentos_examinados: resultado.executionStats.totalDocsExamined,
        claves_examinadas: resultado.executionStats.totalKeysExamined
    };
}

// Compara un recorrido completo, un índice forzado y el plan automático.
function compararPlanes(nombre, coleccion, filtro, nombreIndice) {
    const recorridoCompleto = coleccion
        .find(filtro)
        .hint({ $natural: 1 })
        .explain("executionStats");

    const conIndice = coleccion
        .find(filtro)
        .hint(nombreIndice)
        .explain("executionStats");

    const automatico = coleccion
        .find(filtro)
        .explain("executionStats");

    print("\n" + nombre);
    printjson({
        recorrido_completo: resumir(recorridoCompleto),
        indice_forzado: resumir(conIndice),
        plan_automatico: resumir(automatico)
    });
}

// Ejemplo: órdenes confirmadas de un usuario.
const usuario = db.usuarios.findOne({ rol: "cliente" });
if (usuario) {
    compararPlanes(
        "Órdenes de un usuario",
        db.ordenes_compra,
        { usuario_id: usuario._id, estado: "confirmada" },
        "idx_ordenes_usuario_estado"
    );
}

// Ejemplo: órdenes asociadas al evento de una orden existente.
const orden = db.ordenes_compra.findOne();
if (orden) {
    compararPlanes(
        "Órdenes de un evento",
        db.ordenes_compra,
        { evento_id: orden.evento_id },
        "idx_ordenes_evento_estado"
    );
}

// Ejemplo: eventos programados en Santiago con fecha futura.
compararPlanes(
    "Eventos futuros de Santiago",
    db.eventos,
    {
        estado: "programado",
        "recinto.ciudad": "Santiago",
        fecha_evento: { $gt: new Date() }
    },
    "idx_eventos_estado_ciudad_fecha"
);
