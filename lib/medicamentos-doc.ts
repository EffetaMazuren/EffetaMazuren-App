// Genera el documento Word (.docx) de medicamentos de los caminantes.
// Se abre en Word o en Google Docs (Drive → Nuevo → Subir archivo).
//   Página 1: TODOS los caminantes, con lo que tengan escrito.
//   Página 2: SOLO los que sí toman medicamentos.
//
// docx se importa de forma normal (no bajo demanda) para que el botón no
// dependa de descargar un archivo aparte en el momento del clic: si la app
// se actualizó mientras la página estaba abierta, esa descarga fallaba.
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  AlignmentType, BorderStyle, ShadingType, PageOrientation,
} from 'docx'

export type FilaMedicamento = {
  nombre: string | null
  edad: number | null
  celular: string | null
  mesa: number | null
  habitacion: string | null
  medicamentos: string | null
}

const VALORES_VACIOS = ['no', 'ninguno', 'ninguna', 'na', 'n/a', 'no aplica', 'no tengo', 'ninguno (por el momento)', 'no tiene', '-', '.', 'nada']

// Quita caracteres invisibles (pegados desde formularios u hojas de cálculo)
// que no son válidos dentro de un documento de Word.
function limpiar(texto: unknown): string {
  return String(texto ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
}

export function tieneMedicamento(valor: string | null | undefined): boolean {
  const v = limpiar(valor).toLowerCase()
  return !!v && !VALORES_VACIOS.includes(v)
}

const borde = { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' }
const bordes = { top: borde, bottom: borde, left: borde, right: borde }
const ANCHOS = [3000, 800, 800, 1300, 6400] // en DXA (1/20 de punto)
const TITULOS = ['Caminante', 'Edad', 'Mesa', 'Habitación', 'Medicamentos']

function celda(texto: string, i: number, opciones: { titulo?: boolean; gris?: boolean } = {}) {
  const lineas = (texto || ' ').split('\n')
  return new TableCell({
    width: { size: ANCHOS[i], type: WidthType.DXA },
    borders: bordes,
    shading: opciones.titulo ? { type: ShadingType.CLEAR, color: 'auto', fill: '0F1787' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: lineas.map(linea => new Paragraph({
      children: [new TextRun({
        text: linea,
        bold: !!opciones.titulo,
        color: opciones.titulo ? 'FFFFFF' : opciones.gris ? '9CA3AF' : '111827',
        size: 19,
      })],
    })),
  })
}

function tabla(filas: FilaMedicamento[]) {
  const encabezado = new TableRow({ tableHeader: true, children: TITULOS.map((t, i) => celda(t, i, { titulo: true })) })
  const cuerpo = filas.map(f => {
    const med = limpiar(f.medicamentos)
    const tiene = tieneMedicamento(med)
    return new TableRow({
      cantSplit: true,
      children: [
        celda(limpiar(f.nombre) + (limpiar(f.celular) ? `\n${limpiar(f.celular)}` : ''), 0),
        celda(f.edad ? String(f.edad) : '—', 1),
        celda(f.mesa ? String(f.mesa) : '—', 2),
        celda(limpiar(f.habitacion) || '—', 3),
        celda(tiene ? med : (med || 'Ninguno'), 4, { gris: !tiene }),
      ],
    })
  })
  return new Table({
    width: { size: ANCHOS.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: ANCHOS,
    rows: [encabezado, ...cuerpo],
  })
}

function encabezadoPagina(titulo: string, subtitulo: string, resumen: string) {
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: titulo, bold: true, color: '0F1787', size: 34 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: subtitulo, color: '6B7280', size: 20 })] }),
    new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: resumen, size: 20 })] }),
  ]
}

export async function descargarDocMedicamentos(filas: FilaMedicamento[], nombreRetiro: string, nombreArchivo: string) {
  const ordenadas = [...filas].sort((a, b) => limpiar(a.nombre).localeCompare(limpiar(b.nombre), 'es'))
  const conMed = ordenadas.filter(f => tieneMedicamento(f.medicamentos))
  const fecha = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
  const subtitulo = `${limpiar(nombreRetiro)} · ${fecha}`

  const pagina = {
    size: { orientation: PageOrientation.LANDSCAPE },
    margin: { top: 720, bottom: 720, left: 720, right: 720 },
  }

  const doc = new Document({
    creator: 'Effetá Mazuren',
    title: `${limpiar(nombreRetiro)} - Medicamentos`,
    styles: { default: { document: { run: { font: 'Arial' } } } },
    sections: [
      {
        properties: { page: pagina },
        children: [
          ...encabezadoPagina('Todos los caminantes', subtitulo, `${ordenadas.length} caminantes · ${conMed.length} toman medicamentos.`),
          ordenadas.length ? tabla(ordenadas) : new Paragraph({ children: [new TextRun({ text: 'No hay caminantes.', italics: true })] }),
        ],
      },
      {
        // Cada sección empieza en una página nueva
        properties: { page: pagina },
        children: [
          ...encabezadoPagina('Caminantes que toman medicamentos', subtitulo, `${conMed.length} de ${ordenadas.length} caminantes.`),
          conMed.length ? tabla(conMed) : new Paragraph({ children: [new TextRun({ text: 'Ningún caminante tiene medicamentos registrados.', italics: true, color: '6B7280' })] }),
        ],
      },
    ],
  })

  const blob: Blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
