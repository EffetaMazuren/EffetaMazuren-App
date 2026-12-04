// Genera el documento Word (.docx) de medicamentos de los caminantes.
// Se abre en Word o en Google Docs (Archivo → Abrir → Subir).
// Solo se usa en el navegador (docx se carga bajo demanda).

export type FilaMedicamento = {
  nombre: string
  edad: number | null
  celular: string
  mesa: number | null
  habitacion: string | null
  medicamentos: string
}

const VALORES_VACIOS = ['no', 'ninguno', 'ninguna', 'na', 'n/a', 'no aplica', 'no tengo', 'ninguno (por el momento)', 'no tiene', '-', '.', 'nada']

export function tieneMedicamento(valor: string | null | undefined): boolean {
  const v = (valor || '').trim().toLowerCase()
  return !!v && !VALORES_VACIOS.includes(v)
}

export async function descargarDocMedicamentos(filas: FilaMedicamento[], nombreRetiro: string, nombreArchivo: string) {
  const d: any = await import('docx')
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, HeadingLevel, ShadingType, PageOrientation } = d

  const conMed = filas
    .filter(f => tieneMedicamento(f.medicamentos))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

  const borde = { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' }
  const bordes = { top: borde, bottom: borde, left: borde, right: borde }
  const anchos = [3000, 900, 900, 1300, 6400] // en DXA (1/20 de punto)

  const celda = (texto: string, i: number, titulo = false) => new TableCell({
    width: { size: anchos[i], type: WidthType.DXA },
    borders: bordes,
    shading: titulo ? { type: ShadingType.CLEAR, color: 'auto', fill: '0F1787' } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: String(texto || '').split('\n').map(linea => new Paragraph({
      children: [new TextRun({ text: linea, bold: titulo, color: titulo ? 'FFFFFF' : '111827', size: titulo ? 20 : 20 })],
    })),
  })

  const encabezado = new TableRow({
    tableHeader: true,
    children: ['Caminante', 'Edad', 'Mesa', 'Habitación', 'Medicamentos'].map((t, i) => celda(t, i, true)),
  })

  const filasTabla = conMed.map(f => new TableRow({
    cantSplit: true,
    children: [
      celda(f.nombre + (f.celular ? `\n${f.celular}` : ''), 0),
      celda(f.edad ? String(f.edad) : '—', 1),
      celda(f.mesa ? String(f.mesa) : '—', 2),
      celda(f.habitacion || '—', 3),
      celda(f.medicamentos.trim(), 4),
    ],
  }))

  const fecha = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

  const contenido: any[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Medicamentos de caminantes', bold: true, color: '0F1787', size: 36 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: `${nombreRetiro} · generado el ${fecha}`, color: '6B7280', size: 20 })] }),
    new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: `${conMed.length} de ${filas.length} caminantes tienen medicamentos registrados.`, size: 20 })] }),
  ]

  if (conMed.length > 0) {
    contenido.push(new Table({ width: { size: anchos.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: anchos, rows: [encabezado, ...filasTabla] }))
  } else {
    contenido.push(new Paragraph({ children: [new TextRun({ text: 'Ningún caminante tiene medicamentos registrados.', italics: true, color: '6B7280' })] }))
  }

  const doc = new Document({
    creator: 'Effetá Mazuren',
    title: `${nombreRetiro} - Medicamentos`,
    styles: { default: { document: { run: { font: 'Arial' } } } },
    sections: [{
      properties: { page: { size: { orientation: PageOrientation.LANDSCAPE }, margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
      children: contenido,
    }],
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
