(() => {
    const API_BASE = "https://api.zfileo.com";

    window.ZFILEO_API = API_BASE;

    window.apiUrl = (path) => {
        return API_BASE + (path.startsWith("/") ? path : "/" + path);
    };

    window.backendUrl = (path) => {
        if (/^https?:\/\//i.test(path)) return path;

        return API_BASE + (path.startsWith("/") ? path : "/" + path);
    };

    const originalFetch = window.fetch.bind(window);

    window.fetch = (resource, options = {}) => {
        if (typeof resource === "string" && (
            resource.startsWith("/api/") ||
            resource.startsWith("/download/") ||
            resource.startsWith("/preview/")
        )) {
            resource = API_BASE + resource;
            options = {
                ...options,
                credentials: "include"
            };
        }

        return originalFetch(resource, options);
    };
})();
