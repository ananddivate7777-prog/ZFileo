const extractPdfText =
    require("./utils/pdfTextExtractor");

const pdfPath =
    process.argv[2];

if (!pdfPath) {

    console.log(
        "Please provide PDF path."
    );

    process.exit(1);

}

(async () => {

    try {

        const pages =
            await extractPdfText(
                pdfPath
            );

        console.log(
            "\n================================="
        );

        console.log(
            "PDF TEXT EXTRACTION TEST"
        );

        console.log(
            "=================================\n"
        );


        console.log(
            "Total Pages:",
            pages.length
        );


        for (const page of pages) {

            console.log(
                `\n========== PAGE ${page.page} ==========`
            );


            for (const item of page.items) {

                if (
                    item.text &&
                    item.text.trim()
                ) {

                    console.log(
                        `"${item.text}"`,
                        "| X:",
                        item.x.toFixed(2),
                        "| Y:",
                        item.y.toFixed(2),
                        "| W:",
                        item.width.toFixed(2),
                        "| H:",
                        item.height.toFixed(2)
                    );

                }

            }

        }


        console.log(
            "\n================================="
        );

        console.log(
            "TEST COMPLETED"
        );

        console.log(
            "================================="
        );


    }

    catch (error) {

        console.error(
            "\nPDF TEXT EXTRACTION ERROR:"
        );

        console.error(
            error
        );

        process.exit(1);

    }

})();