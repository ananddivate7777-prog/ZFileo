const path = require("path");
const pdfToEditablePpt = require("./utils/pdfToEditablePpt");

const inputPdf =
    path.join(
        process.env.USERPROFILE,
        "Desktop",
        "unit 3.4.pdf"
    );

const outputPpt =
    path.join(
        process.env.USERPROFILE,
        "Desktop",
        "ZFileo_Node_Test.pptx"
    );


(async () => {

    console.log("=================================");
    console.log("NODE → PYTHON → EDITABLE PPT TEST");
    console.log("=================================");

    console.log("Input:", inputPdf);
    console.log("Output:", outputPpt);

    try {

        const result =
            await pdfToEditablePpt(
                inputPdf,
                outputPpt
            );

        console.log("");
        console.log("=================================");
        console.log("TEST SUCCESSFUL");
        console.log("=================================");
        console.log("Created:", result);
        console.log("=================================");

    } catch (error) {

        console.error("");
        console.error("=================================");
        console.error("TEST FAILED");
        console.error("=================================");
        console.error(error);
        console.error("=================================");

    }

})();