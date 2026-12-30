import { PDFDocument } from 'pdf-lib';

export async function mergePdfFiles(files) {
    const mergedPdf = await PDFDocument.create();

    for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);

        const copiedPages = await mergedPdf.copyPages(
            pdf,
            pdf.getPageIndices()
        );

        copiedPages.forEach(page => {
            mergedPdf.addPage(page);
        });
    }

    const pdfBytes = await mergedPdf.save();

    return new Blob([pdfBytes], {
        type: 'application/pdf'
    });
}
