const fs = require("fs");
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.mjs");

async function extractPdfText(pdfPath) {

    const data =
        new Uint8Array(
            fs.readFileSync(pdfPath)
        );

    const pdf =
        await pdfjsLib.getDocument({
            data
        }).promise;

    const pages = [];

    for (
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber++
    ) {

        const page =
            await pdf.getPage(
                pageNumber
            );

        const content =
            await page.getTextContent();

        console.log(
    "PAGE",
    pageNumber,
    "TEXT ITEMS:",
    content.items.length
);

console.log(
    content.items
);

        const items =
            content.items.map(
                item => ({
                    text: item.str,
                    x: item.transform[4],
                    y: item.transform[5],
                    width: item.width,
                    height: item.height
                })
            );

        pages.push({
            page: pageNumber,
            items
        });

    }

    return pages;
}

module.exports =
    extractPdfText;