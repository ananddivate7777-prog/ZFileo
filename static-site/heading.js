/* =========================================
   ZFileo TYPING HEADING ANIMATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const animatedTool = document.getElementById("animated-tool");

    if (!animatedTool) return;

    const tools = [
        "Image to PDF",
        "Image Files",
        "PDF to Word",
        "DOCX Files",
        "Word to PDF",
        "PDF to PPTX",
        "PPTX to PDF",
        "PPTX Files",
        "JPG to PNG",
        "PNG to JPG",
        "or Merge PDF",
        "JPG Files",
        "or Split PDF",
        "PNG Files",
        "Video to Audio",
        "MP4 to MP3",
        "Video Files",
        "MP3 Files",
        "or Generate QR",
        "Audio Files"
    ];

    let toolIndex = 0;
    let charIndex = 0;

    let isDeleting = false;

    const typingSpeed = 90;
    const deletingSpeed = 55;
    const pauseAfterTyping = 1500;
    const pauseAfterDeleting = 400;


    function typeAnimation() {

        const currentTool = tools[toolIndex];

        if (!isDeleting) {

            // TYPE
            animatedTool.textContent =
                currentTool.substring(0, charIndex + 1);

            charIndex++;

            // Finished typing
            if (charIndex === currentTool.length) {

                setTimeout(() => {
                    isDeleting = true;
                    typeAnimation();
                }, pauseAfterTyping);

                return;
            }

            setTimeout(typeAnimation, typingSpeed);

        } else {

            // BACKSPACE
            animatedTool.textContent =
                currentTool.substring(0, charIndex - 1);

            charIndex--;

            // Finished deleting
            if (charIndex === 0) {

                isDeleting = false;

                toolIndex = (toolIndex + 1) % tools.length;

                setTimeout(typeAnimation, pauseAfterDeleting);

                return;
            }

            setTimeout(typeAnimation, deletingSpeed);
        }
    }


    // Start animation
    typeAnimation();

});