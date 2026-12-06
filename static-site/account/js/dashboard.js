// =====================================================
// ZFileo - ACCOUNT DASHBOARD
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    "use strict";


    // =================================================
    // ELEMENTS
    // =================================================

    const userName =
        document.getElementById("userName");

    const userEmail =
        document.getElementById("userEmail");

    const profileAvatar =
        document.getElementById("profileAvatar");

    const accountFullName =
        document.getElementById("accountFullName");

    const accountEmail =
        document.getElementById("accountEmail");

    const authProvider =
        document.getElementById("authProvider");

    const accountStatus =
        document.getElementById("accountStatus");

    const accountStatusDetail =
        document.getElementById("accountStatusDetail");

    const createdAt =
        document.getElementById("createdAt");

    const lastLoginAt =
        document.getElementById("lastLoginAt");

    const totalConversions =
        document.getElementById("totalConversions");

    const filesProcessed =
        document.getElementById("filesProcessed");

    const successfulConversions =
        document.getElementById(
            "successfulConversions"
        );

    const logoutBtn =
        document.getElementById("logoutBtn");

    const clearHistoryBtn =
        document.getElementById(
            "clearHistoryBtn"
        );

    const recentConversions =
        document.getElementById(
            "recentConversions"
        );

    const emptyConversions =
        document.getElementById(
            "emptyConversions"
        );


    // =================================================
    // INITIALIZE
    // =================================================

    loadDashboard();


    // =================================================
    // LOAD DASHBOARD
    // =================================================

    async function loadDashboard() {

        try {

            const response =
                await fetch(
                    "/api/dashboard",
                    {
                        method: "GET",

                        credentials: "include",

                        cache: "no-store",

                        headers: {
                            "Accept":
                                "application/json"
                        }
                    }
                );


            // -----------------------------------------
            // NOT AUTHENTICATED
            // -----------------------------------------

            if (
                response.status === 401
            ) {

                window.location.href =
                    "/account/login-zfileo";

                return;
            }


            // -----------------------------------------
            // SERVER ERROR
            // -----------------------------------------

            if (!response.ok) {

                throw new Error(
                    "Unable to load dashboard."
                );
            }


            const data =
                await response.json();


            if (
                !data ||
                data.success !== true ||
                !data.user
            ) {

                throw new Error(
                    "Invalid dashboard response."
                );
            }


            // -----------------------------------------
            // DISPLAY USER
            // -----------------------------------------

            populateUser(
                data.user
            );


            // -----------------------------------------
            // DISPLAY STATISTICS
            // -----------------------------------------

            loadConversionStatistics(
                data.stats
            );


            // -----------------------------------------
            // DISPLAY RECENT CONVERSIONS
            // -----------------------------------------

            loadRecentConversions(
                data.recentConversions
            );


            // -----------------------------------------
            // GOOGLE RESULT MESSAGE
            // -----------------------------------------

            handleGoogleMessage();


        } catch (error) {

            console.error(
                "ZFileo Dashboard Error:",
                error
            );


            showDashboardMessage(
                "Unable to load dashboard data."
            );

        }

    }



    // =================================================
    // POPULATE USER INFORMATION
    // =================================================

    function populateUser(user) {

        const fullName =
            user.full_name ||
            "User";


        const email =
            user.email ||
            "â€”";


        // -----------------------------------------
        // NAME
        // -----------------------------------------

        if (userName) {

            userName.textContent =
                fullName;

        }


        // -----------------------------------------
        // EMAIL
        // -----------------------------------------

        if (userEmail) {

            userEmail.textContent =
                email;

        }


        // -----------------------------------------
        // AVATAR
        // -----------------------------------------

        if (profileAvatar) {

            const firstLetter =
                fullName
                    .trim()
                    .charAt(0)
                    .toUpperCase();


            profileAvatar.textContent =
                firstLetter ||
                "A";

        }


        // -----------------------------------------
        // ACCOUNT DETAILS
        // -----------------------------------------

        if (accountFullName) {

            accountFullName.textContent =
                fullName;

        }


        if (accountEmail) {

            accountEmail.textContent =
                email;

        }


        // -----------------------------------------
        // AUTH PROVIDER
        // -----------------------------------------

        if (authProvider) {

            authProvider.textContent =
                formatAuthProvider(
                    user.auth_provider
                );

        }


        // -----------------------------------------
        // ACCOUNT STATUS
        // -----------------------------------------

        const status =
            user.status ||
            "active";


        const formattedStatus =
            formatStatus(
                status
            );


        if (accountStatus) {

            accountStatus.textContent =
                formattedStatus;

        }


        if (accountStatusDetail) {

            accountStatusDetail.textContent =
                formattedStatus;

        }


        // -----------------------------------------
        // CREATED AT
        // -----------------------------------------

        if (createdAt) {

            createdAt.textContent =
                formatDate(
                    user.created_at
                );

        }


        // -----------------------------------------
        // LAST LOGIN
        // -----------------------------------------

        if (lastLoginAt) {

            lastLoginAt.textContent =
                formatDate(
                    user.last_login_at
                );

        }

    }



    // =================================================
    // AUTH PROVIDER FORMAT
    // =================================================

    function formatAuthProvider(
        provider
    ) {

        if (!provider) {

            return "Google";

        }


        const value =
            String(provider)
                .toLowerCase();


        if (
            value === "google"
        ) {

            return "Google";

        }


        return provider
            .charAt(0).toUpperCase() +
            provider.slice(1);

    }



    // =================================================
    // STATUS FORMAT
    // =================================================

    function formatStatus(
        status
    ) {

        const value =
            String(
                status || "active"
            )
            .toLowerCase();


        if (
            value === "active"
        ) {

            return "Active";

        }


        if (
            value === "disabled"
        ) {

            return "Disabled";

        }


        if (
            value === "suspended"
        ) {

            return "Suspended";

        }


        return (
            value.charAt(0)
                .toUpperCase() +
            value.slice(1)
        );

    }



    // =================================================
    // PARSE DATABASE DATE
    // =================================================
    //
    // SQLite CURRENT_TIMESTAMP stores UTC:
    //
    // YYYY-MM-DD HH:mm:ss
    //
    // JavaScript can otherwise interpret a timezone-less
    // SQLite timestamp as local time.
    //
    // This function explicitly treats SQLite timestamps
    // as UTC before converting them to India time.
    // =================================================

    function parseDatabaseDate(
        value
    ) {

        if (!value) {

            return null;

        }


        if (
            value instanceof Date
        ) {

            return value;

        }


        let stringValue =
            String(value).trim();


        if (!stringValue) {

            return null;

        }


        // -----------------------------------------
        // SQLite UTC format
        // -----------------------------------------

        if (
            /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/
                .test(stringValue)
        ) {

            stringValue =
                stringValue.replace(
                    " ",
                    "T"
                ) + "Z";

        }


        const date =
            new Date(stringValue);


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return null;

        }


        return date;

    }



    // =================================================
    // FORMAT DATE
    // =================================================

    function formatDate(
        value
    ) {

        const date =
            parseDatabaseDate(
                value
            );


        if (!date) {

            return "â€”";

        }


        return date.toLocaleDateString(
            "en-IN",
            {
                timeZone: "Asia/Kolkata",

                day: "2-digit",

                month: "short",

                year: "numeric"
            }
        );

    }



    // =================================================
    // FORMAT DATE + TIME
    // =================================================

    function formatDateTime(
        value
    ) {

        const date =
            parseDatabaseDate(
                value
            );


        if (!date) {

            return "â€”";

        }


        return date.toLocaleString(
            "en-IN",
            {
                timeZone: "Asia/Kolkata",

                day: "2-digit",

                month: "short",

                year: "numeric",

                hour: "2-digit",

                minute: "2-digit",

                hour12: true
            }
        );

    }



    // =================================================
    // FORMAT FILE SIZE
    // =================================================

    function formatFileSize(
        bytes
    ) {

        if (
            bytes === null ||
            bytes === undefined ||
            bytes === ""
        ) {

            return "â€”";

        }


        const size =
            Number(bytes);


        if (
            !Number.isFinite(size) ||
            size < 0
        ) {

            return "â€”";

        }


        if (size === 0) {

            return "0 B";

        }


        const units = [
            "B",
            "KB",
            "MB",
            "GB"
        ];


        const exponent =
            Math.min(
                Math.floor(
                    Math.log(size) /
                    Math.log(1024)
                ),
                units.length - 1
            );


        const value =
            size /
            Math.pow(
                1024,
                exponent
            );


        return (
            value.toFixed(
                exponent === 0
                    ? 0
                    : 2
            ) +
            " " +
            units[exponent]
        );

    }



    // =================================================
    // STATUS DISPLAY
    // =================================================

    function formatConversionStatus(
        status
    ) {

        const value =
            String(
                status || ""
            )
            .toLowerCase();


        if (
            value === "success"
        ) {

            return "Successful";

        }


        if (
            value === "failed"
        ) {

            return "Failed";

        }


        return (
            value.charAt(0)
                .toUpperCase() +
            value.slice(1)
        );

    }



    // =================================================
    // CONVERSION STATISTICS
    // =================================================

    function loadConversionStatistics(
        stats
    ) {

        stats =
            stats || {};


        if (totalConversions) {

            totalConversions.textContent =
                Number(
                    stats.totalConversions || 0
                );

        }


        if (filesProcessed) {

            filesProcessed.textContent =
                Number(
                    stats.filesProcessed || 0
                );

        }


        if (successfulConversions) {

            successfulConversions.textContent =
                Number(
                    stats.successfulConversions || 0
                );

        }

    }



    // =================================================
    // RECENT CONVERSIONS
    // =================================================

    function loadRecentConversions(
        conversions
    ) {

        if (!recentConversions) {

            return;

        }


        conversions =
            Array.isArray(
                conversions
            )
                ? conversions
                : [];


        // -----------------------------------------
        // REMOVE OLD TABLE
        // -----------------------------------------

        const existingTableWrapper =
            recentConversions.querySelector(
                ".conversion-table-wrapper"
            );


        if (existingTableWrapper) {

            existingTableWrapper.remove();

        }


        // -----------------------------------------
        // REMOVE OLD LIST
        // -----------------------------------------

        const existingList =
            recentConversions.querySelector(
                ".conversion-list"
            );


        if (existingList) {

            existingList.remove();

        }


        // -----------------------------------------
        // NO CONVERSIONS
        // -----------------------------------------

        if (
            conversions.length === 0
        ) {

            if (emptyConversions) {

                emptyConversions.style.display =
                    "block";

            }


            return;

        }


        // -----------------------------------------
        // HIDE EMPTY MESSAGE
        // -----------------------------------------

        if (emptyConversions) {

            emptyConversions.style.display =
                "none";

        }


        // -----------------------------------------
        // TABLE WRAPPER
        // -----------------------------------------

        const tableWrapper =
            document.createElement(
                "div"
            );


        tableWrapper.className =
            "conversion-table-wrapper";


        // -----------------------------------------
        // TABLE
        // -----------------------------------------

        const table =
            document.createElement(
                "table"
            );


        table.className =
            "conversion-table";


        // -----------------------------------------
        // TABLE HEADER
        // -----------------------------------------

        const thead =
            document.createElement(
                "thead"
            );


        const headerRow =
            document.createElement(
                "tr"
            );


        const headers = [
            "File",
            "Tool",
            "Format",
            "Status",
            "Date & Time",
            "Size"
        ];


        headers.forEach(
            (headerText) => {

                const th =
                    document.createElement(
                        "th"
                    );


                th.textContent =
                    headerText;


                headerRow.appendChild(
                    th
                );

            }
        );


        thead.appendChild(
            headerRow
        );


        table.appendChild(
            thead
        );


        // -----------------------------------------
        // TABLE BODY
        // -----------------------------------------

        const tbody =
            document.createElement(
                "tbody"
            );


        conversions.forEach(
            (conversion) => {

                // =================================
                // ONE CONVERSION = ONE ROW
                // =================================

                const row =
                    document.createElement(
                        "tr"
                    );


                // ---------------------------------
                // FILE
                // ---------------------------------

                const fileCell =
                    document.createElement(
                        "td"
                    );


                fileCell.className =
                    "conversion-file-cell";


                const fileName =
                    document.createElement(
                        "span"
                    );


                fileName.className =
                    "conversion-file-name";


                fileName.textContent =
                    conversion.original_filename ||
                    "Unknown file";


                if (
                    conversion.original_filename
                ) {

                    fileName.title =
                        conversion.original_filename;

                }


                fileCell.appendChild(
                    fileName
                );


                row.appendChild(
                    fileCell
                );


                // ---------------------------------
                // TOOL
                // ---------------------------------

                const toolCell =
                    document.createElement(
                        "td"
                    );


                const tool =
                    document.createElement(
                        "span"
                    );


                tool.className =
                    "conversion-tool";


                tool.textContent =
                    conversion.tool_name ||
                    "Conversion";


                toolCell.appendChild(
                    tool
                );


                row.appendChild(
                    toolCell
                );


                // ---------------------------------
                // FORMAT
                // ---------------------------------

                const formatCell =
                    document.createElement(
                        "td"
                    );


                const source =
                    conversion.source_format ||
                    "â€”";


                const target =
                    conversion.target_format ||
                    "â€”";


                const format =
                    document.createElement(
                        "span"
                    );


                format.className =
                    "conversion-format";


                format.textContent =
                    source +
                    " \u2192 " +
                    target;


                formatCell.appendChild(
                    format
                );


                row.appendChild(
                    formatCell
                );


                // ---------------------------------
                // STATUS
                // ---------------------------------

                const statusCell =
                    document.createElement(
                        "td"
                    );


                const status =
                    document.createElement(
                        "span"
                    );


                status.className =
                    "conversion-status";


                const conversionStatus =
                    String(
                        conversion.status || ""
                    )
                    .toLowerCase();


                status.textContent =
                    formatConversionStatus(
                        conversion.status
                    );


                if (
                    conversionStatus ===
                    "success"
                ) {

                    status.classList.add(
                        "success"
                    );

                } else {

                    status.classList.add(
                        "failed"
                    );

                }


                statusCell.appendChild(
                    status
                );


                row.appendChild(
                    statusCell
                );


                // ---------------------------------
                // DATE + TIME
                // ---------------------------------

                const dateCell =
                    document.createElement(
                        "td"
                    );


                const date =
                    document.createElement(
                        "span"
                    );


                date.className =
                    "conversion-date";


                date.textContent =
                    formatDateTime(
                        conversion.created_at
                    );


                dateCell.appendChild(
                    date
                );


                row.appendChild(
                    dateCell
                );


                // ---------------------------------
                // FILE SIZE
                // ---------------------------------

                const sizeCell =
                    document.createElement(
                        "td"
                    );


                const size =
                    document.createElement(
                        "span"
                    );


                size.className =
                    "conversion-size";


                size.textContent =
                    formatFileSize(
                        conversion.file_size
                    );


                sizeCell.appendChild(
                    size
                );


                row.appendChild(
                    sizeCell
                );


                // ---------------------------------
                // ERROR MESSAGE
                // ---------------------------------

                if (
                    conversion.error_message
                ) {

                    row.title =
                        conversion.error_message;

                }


                // ---------------------------------
                // APPEND ROW
                // ---------------------------------

                tbody.appendChild(
                    row
                );

            }
        );


        table.appendChild(
            tbody
        );


        tableWrapper.appendChild(
            table
        );


        recentConversions.appendChild(
            tableWrapper
        );

    }



    // =================================================
    // LOGOUT
    // =================================================

    if (logoutBtn) {

        logoutBtn.addEventListener(
            "click",
            async () => {

                const originalText =
                    logoutBtn.textContent;


                logoutBtn.disabled =
                    true;


                logoutBtn.textContent =
                    "Logging out...";


                try {

                    const response =
                        await fetch(
                            "/api/auth/logout",
                            {
                                method: "POST",

                                credentials:
                                    "include",

                                headers: {
                                    "Accept":
                                        "application/json"
                                }
                            }
                        );


                    if (
                        !response.ok
                    ) {

                        throw new Error(
                            "Logout failed."
                        );

                    }


                    window.location.href =
                        "/account/login-zfileo";


                } catch (error) {

                    console.error(
                        "ZFileo Logout Error:",
                        error
                    );


                    alert(
                        "Unable to log out right now. Please try again."
                    );


                    logoutBtn.disabled =
                        false;


                    logoutBtn.textContent =
                        originalText;

                }

            }
        );

    }



    // =================================================
    // CLEAR HISTORY
    // =================================================

    if (clearHistoryBtn) {

        clearHistoryBtn.addEventListener(
            "click",
            () => {

                alert(
                    "Conversion history deletion will be connected after conversion logging is enabled."
                );

            }
        );

    }



    // =================================================
    // GOOGLE LOGIN MESSAGE
    // =================================================

    function handleGoogleMessage() {

        const params =
            new URLSearchParams(
                window.location.search
            );


        const googleStatus =
            params.get("google");


        if (!googleStatus) {

            return;

        }


        if (
            googleStatus ===
            "welcome"
        ) {

            showDashboardMessage(
                "Welcome!"
            );

        }


        else if (
            googleStatus ===
            "created"
        ) {

            showDashboardMessage(
                "Account created successfully!"
            );

        }


        // -----------------------------------------
        // REMOVE QUERY PARAMETER
        // -----------------------------------------

        const cleanUrl =
            window.location.pathname;


        window.history.replaceState(
            {},
            document.title,
            cleanUrl
        );

    }



    // =================================================
    // DASHBOARD MESSAGE
    // =================================================

    function showDashboardMessage(
        message
    ) {

        const messageBox =
            document.createElement(
                "div"
            );


        messageBox.textContent =
            message;


        messageBox.style.position =
            "fixed";


        messageBox.style.top =
            "102px";


        messageBox.style.left =
            "50%";


        messageBox.style.transform =
            "translateX(-50%)";


        messageBox.style.zIndex =
            "9999";


        messageBox.style.padding =
            "12px 20px";


        messageBox.style.borderRadius =
            "10px";


        messageBox.style.background =
            "#5b5cf0";


        messageBox.style.color =
            "#ffffff";


        messageBox.style.fontSize =
            "14px";


        messageBox.style.fontWeight =
            "600";


        messageBox.style.boxShadow =
            "0 8px 25px rgba(0,0,0,0.12)";


        document.body.appendChild(
            messageBox
        );


        setTimeout(
            () => {

                messageBox.style.opacity =
                    "0";


                messageBox.style.transition =
                    "opacity 0.3s ease";


                setTimeout(
                    () => {

                        messageBox.remove();

                    },
                    300
                );

            },
            2500
        );

    }

});