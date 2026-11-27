// =====================================================
// ZFILEO - CONVERSION PROGRESS BAR
// =====================================================

(function () {

    let container = null;
    let bar = null;

    let progress = 0;
    let timer = null;

    // -------------------------------------------------
    // CREATE PROGRESS BAR
    // -------------------------------------------------

    function createProgressBar() {

        if (container) return;

        container = document.createElement("div");
        container.id = "zfileo-progress-container";

        bar = document.createElement("div");
        bar.id = "zfileo-progress-bar";

        container.appendChild(bar);
        document.body.appendChild(container);

        positionBar();

        window.addEventListener("resize", positionBar);
    }


    // -------------------------------------------------
    // POSITION BELOW NAVBAR
    // -------------------------------------------------

    function positionBar() {

        if (!container) return;

        const nav =
            document.querySelector("nav") ||
            document.querySelector("header") ||
            document.querySelector(".navbar") ||
            document.querySelector(".main-nav");

        if (nav) {

            const rect = nav.getBoundingClientRect();

            container.style.top = `${rect.bottom}px`;

        } else {

            container.style.top = "0px";
        }
    }


    // -------------------------------------------------
    // SET PROGRESS
    // -------------------------------------------------

    function setProgress(value) {

        if (!bar) return;

        progress = Math.max(0, Math.min(value, 100));

        bar.style.width = `${progress}%`;
    }


    // -------------------------------------------------
    // START
    // -------------------------------------------------

    function start() {

        createProgressBar();

        // Stop previous animation if any
        if (timer) {
            clearInterval(timer);
            timer = null;
        }

        progress = 0;

        setProgress(0);

        positionBar();

        container.classList.add("active");


        // -------------------------------------------------
        // SLOW SIMULATED PROGRESS
        //
        // IMPORTANT:
        // Never reaches 100% automatically.
        // Stops at 90% until real conversion completes.
        // -------------------------------------------------

        timer = setInterval(() => {

            if (progress >= 90) {
                clearInterval(timer);
                timer = null;
                return;
            }


            let increment = 0;

            // Fast initially
            if (progress < 20) {

                increment = 2;

            }

            // Then gradually slower
            else if (progress < 50) {

                increment = 1.2;

            }

            else if (progress < 75) {

                increment = 0.7;

            }

            else if (progress < 85) {

                increment = 0.4;

            }

            else {

                increment = 0.15;
            }


            setProgress(progress + increment);

        }, 500);
    }


    // -------------------------------------------------
    // MANUAL PROGRESS
    //
    // Optional function for future use.
    // -------------------------------------------------

    function set(value) {

        createProgressBar();

        setProgress(value);
    }


    // -------------------------------------------------
    // COMPLETE
    //
    // This is called ONLY when backend conversion
    // has actually completed successfully.
    // -------------------------------------------------

    function complete() {

        createProgressBar();

        // Stop fake progress
        if (timer) {
            clearInterval(timer);
            timer = null;
        }


        // Immediately complete to 100%
        setProgress(100);


        // Hide after completion animation
        setTimeout(() => {

            if (container) {
                container.classList.remove("active");
            }

            // Reset for next conversion
            setTimeout(() => {

                setProgress(0);

            }, 200);

        }, 250);
    }


    // -------------------------------------------------
    // HIDE
    //
    // Used when conversion fails/cancelled.
    // -------------------------------------------------

    function hide() {

        if (timer) {
            clearInterval(timer);
            timer = null;
        }

        if (!container) return;

        container.classList.remove("active");

        setTimeout(() => {

            setProgress(0);

        }, 200);
    }


    // -------------------------------------------------
    // PUBLIC API
    // -------------------------------------------------

    window.ZFileoProgress = {

        start: start,

        set: set,

        complete: complete,

        hide: hide

    };

})();