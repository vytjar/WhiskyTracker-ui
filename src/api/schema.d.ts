export interface paths {
    "/api/stores": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Stores and when their prices were last updated */
        get: operations["GetStores"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/products": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search products
         * @description Products sold in the most stores come first, then by name.
         */
        get: operations["SearchProducts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/products/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** A product with every store listing of it */
        get: operations["GetProduct"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/products/{id}/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Price history of a product, one series per store listing */
        get: operations["GetProductHistory"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/changes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Recent shelf-price, stock and listing changes, newest first */
        get: operations["GetChanges"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Start Google sign-in
         * @description Navigate the browser here (it is not a fetch call). It redirects to Google and, after sign-in, back to returnUrl with the session cookie set. If sign-in fails or is cancelled, it redirects to /?signInError=1; if the server has no Google sign-in configured, back to returnUrl with signInError=unavailable added. Only a returnUrl that isn't a path on this site gets a 400 problem.
         */
        get: operations["Login"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Sign out
         * @description Ends the session; succeeds whether or not anyone was signed in. Send Content-Type: application/json (the body can be {}).
         */
        post: operations["Logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The signed-in user
         * @description 401 when not signed in; the UI uses this to choose between 'Sign in' and the user menu.
         */
        get: operations["GetMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/me/watchlist": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The signed-in user's followed bottles, newest first
         * @description To show whether a product page's product is followed, look for an item with that productId (or a listingId of one of its listings).
         */
        get: operations["GetWatchlist"];
        put?: never;
        /**
         * Follow a product or one store's listing
         * @description Idempotent: following something already followed returns the existing item with 200 (and sets targetPrice if one is given) instead of 201. At most 500 items per user.
         */
        post: operations["FollowItem"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/me/watchlist/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Stop following
         * @description Send Content-Type: application/json like every call that changes data (no body needed).
         */
        delete: operations["UnfollowItem"];
        options?: never;
        head?: never;
        /** Change an item's target price */
        patch: operations["UpdateWatchlistItem"];
        trace?: never;
    };
    "/api/me/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The signed-in user's notifications, newest change first
         * @description Made after each scrape (three times a day) for changes of followed bottles after they were followed, up to 3 days back: price drop or rise, back in or out of stock, or targetReached when the bottle just became buyable (in stock) at or below the target price, which takes the place of priceDrop or backInStock. A product follow covers every store's listing of it, including one matched to it later.
         */
        get: operations["GetNotifications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/me/notifications/unread-count": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Number of unread notifications, for the badge */
        get: operations["GetUnreadNotificationCount"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/me/notifications/{id}/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Mark one notification read
         * @description Idempotent; a notification already read keeps its first readAt. Send Content-Type: application/json (no body needed).
         */
        post: operations["MarkNotificationRead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/me/notifications/read-all": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Mark every notification read
         * @description Send Content-Type: application/json (no body needed).
         */
        post: operations["MarkAllNotificationsRead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ChangeDto: {
            kind: components["schemas"]["ChangeKind"];
            /**
             * Format: date-time
             * @description When the change was seen; for Gone, when the listing was last seen.
             */
            at: string;
            /** Format: int32 */
            listingId: number;
            /**
             * Format: int32
             * @description Null only for a listing that hasn't been matched to a product yet (matching runs after each scrape).
             */
            productId: null | number;
            productName: null | string;
            listingName: string;
            store: components["schemas"]["StoreRef"];
            /** Format: double */
            previousPrice: null | number;
            /** Format: double */
            price: null | number;
            previousInStock: null | boolean;
            inStock: null | boolean;
            /**
             * Format: int32
             * @description Size in ml of this store listing (else of its product), if known. Product names don't include it, and one name can come in several sizes.
             */
            volumeMl: null | number;
        };
        /** @enum {unknown} */
        ChangeKind: "new" | "priceChange" | "stockChange" | "gone";
        FollowRequest: {
            /** Format: int32 */
            productId?: null | number;
            /** Format: int32 */
            listingId?: null | number;
            /**
             * Format: double
             * @description Optional alert price in EUR, more than 0, at most 2 decimals.
             */
            targetPrice?: null | number;
        };
        HttpValidationProblemDetails: {
            type?: null | string;
            title?: null | string;
            /** Format: int32 */
            status?: null | number;
            detail?: null | string;
            instance?: null | string;
            errors?: {
                [key: string]: string[];
            };
        };
        ListingDto: {
            /** Format: int32 */
            id: number;
            store: components["schemas"]["StoreRef"];
            /** @description Link to the product on the store's site. */
            url: string;
            /** @description The store's own product name. */
            rawName: string;
            /**
             * Format: double
             * @description Current shelf price in EUR; null if never seen with a price.
             */
            price: null | number;
            inStock: boolean;
            /**
             * Format: date-time
             * @description When the current price was first seen.
             */
            priceSince: null | string;
            /**
             * Format: date-time
             * @description When the listing was last seen in a scrape.
             */
            lastSeenAt: string;
            /** @description False once the listing disappeared from the store. */
            isActive: boolean;
        };
        ListingHistory: {
            /** Format: int32 */
            listingId: number;
            store: components["schemas"]["StoreRef"];
            isActive: boolean;
            /** Format: date-time */
            lastSeenAt: string;
            snapshots: components["schemas"]["SnapshotDto"][];
        };
        MeDto: {
            displayName: string;
            /** @description The Google account's email, if it shared one. */
            email: null | string;
            /** @description Profile picture URL from Google, if any. */
            avatarUrl: null | string;
        };
        NotificationDto: {
            /** Format: int32 */
            id: number;
            kind: components["schemas"]["NotificationKind"];
            /**
             * Format: date-time
             * @description When the store's price or stock changed. Can be up to 3 days before the notification appears, e.g. when a store's listing was only just matched to a followed product.
             */
            at: string;
            /**
             * Format: date-time
             * @description When it was marked read; null while unread.
             */
            readAt: null | string;
            /** Format: int32 */
            listingId: number;
            /**
             * Format: int32
             * @description The listing's product now (null if it isn't matched to one).
             */
            productId: null | number;
            productName: null | string;
            /** @description The name the store uses. */
            listingName: string;
            store: components["schemas"]["StoreRef"];
            /** @description The listing's page in the store. */
            url: string;
            /** Format: double */
            previousPrice: number;
            /** Format: double */
            price: number;
            previousInStock: boolean;
            inStock: boolean;
            /**
             * Format: double
             * @description The follower's target price when the notification was made (not when the price changed), if any.
             */
            targetPrice: null | number;
            /**
             * Format: int32
             * @description Size in ml of this store listing (else of its product), if known. Product names don't include it, and one name can come in several sizes.
             */
            volumeMl: null | number;
        };
        /** @enum {unknown} */
        NotificationKind: "targetReached" | "priceDrop" | "priceRise" | "backInStock" | "outOfStock";
        PagedResultOfChangeDto: {
            items: components["schemas"]["ChangeDto"][];
            /**
             * Format: int32
             * @description 1-based page number.
             */
            page: number;
            /** Format: int32 */
            pageSize: number;
            /**
             * Format: int32
             * @description Total number of items across all pages.
             */
            total: number;
        };
        PagedResultOfNotificationDto: {
            items: components["schemas"]["NotificationDto"][];
            /**
             * Format: int32
             * @description 1-based page number.
             */
            page: number;
            /** Format: int32 */
            pageSize: number;
            /**
             * Format: int32
             * @description Total number of items across all pages.
             */
            total: number;
        };
        PagedResultOfProductSummary: {
            items: components["schemas"]["ProductSummary"][];
            /**
             * Format: int32
             * @description 1-based page number.
             */
            page: number;
            /** Format: int32 */
            pageSize: number;
            /**
             * Format: int32
             * @description Total number of items across all pages.
             */
            total: number;
        };
        ProblemDetails: {
            type?: null | string;
            title?: null | string;
            /** Format: int32 */
            status?: null | number;
            detail?: null | string;
            instance?: null | string;
        };
        ProductDetail: {
            /** Format: int32 */
            id: number;
            name: string;
            brand: null | string;
            /** Format: int32 */
            ageYears: null | number;
            /** Format: int32 */
            volumeMl: null | number;
            /** Format: double */
            abv: null | number;
            ean: null | string;
            imageUrl: null | string;
            /** Format: double */
            lowestPrice: null | number;
            lowestPriceStore: null | components["schemas"]["StoreRef"];
            /** Format: int32 */
            storeCount: number;
            inStock: boolean;
            listings: components["schemas"]["ListingDto"][];
        };
        ProductHistory: {
            /** Format: int32 */
            productId: number;
            listings: components["schemas"]["ListingHistory"][];
        };
        ProductSummary: {
            /** Format: int32 */
            id: number;
            name: string;
            brand: null | string;
            /** Format: int32 */
            ageYears: null | number;
            /** Format: int32 */
            volumeMl: null | number;
            /** Format: double */
            abv: null | number;
            imageUrl: null | string;
            /**
             * Format: double
             * @description Lowest current shelf price in EUR among listings that are in stock; if none is in stock, among all active listings. Null if no active listing has a price.
             */
            lowestPrice: null | number;
            lowestPriceStore: null | components["schemas"]["StoreRef"];
            /**
             * Format: int32
             * @description Number of stores currently listing this product.
             */
            storeCount: number;
            /** @description True if any store currently has it in stock. */
            inStock: boolean;
        };
        SnapshotDto: {
            /** Format: date-time */
            scrapedAt: string;
            /** Format: double */
            price: number;
            inStock: boolean;
        };
        StoreDto: {
            code: string;
            name: string;
            baseUrl: string;
            /**
             * Format: date-time
             * @description When the last successful scrape finished; null if there hasn't been one.
             */
            lastSuccessfulScrapeAt: null | string;
        };
        StoreRef: {
            code: string;
            name: string;
        };
        UnreadCountDto: {
            /** Format: int32 */
            count: number;
        };
        UpdateWatchlistItemRequest: {
            /**
             * Format: double
             * @description New alert price in EUR; null removes the target. Must always be sent, so leaving it out can't clear a target by accident.
             */
            targetPrice: null | number;
        };
        WatchedListing: {
            /** Format: int32 */
            id: number;
            store: components["schemas"]["StoreRef"];
            /** @description The listing's page in the store. */
            url: string;
            /** @description The name the store uses. */
            rawName: string;
            /**
             * Format: double
             * @description Current shelf price; null if never priced.
             */
            price: null | number;
            inStock: boolean;
            /** @description False when the store no longer lists it. */
            isActive: boolean;
        };
        WatchlistItemDto: {
            /** Format: int32 */
            id: number;
            /**
             * Format: int32
             * @description The followed product; null when a single listing is followed.
             */
            productId: null | number;
            /**
             * Format: int32
             * @description The followed listing; null when a whole product is followed.
             */
            listingId: null | number;
            /**
             * Format: double
             * @description Alert when the shelf price is at or below this; null for no target.
             */
            targetPrice: null | number;
            /** Format: date-time */
            createdAt: string;
            product: null | components["schemas"]["ProductSummary"];
            listing: null | components["schemas"]["WatchedListing"];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    GetStores: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StoreDto"][];
                };
            };
        };
    };
    SearchProducts: {
        parameters: {
            query?: {
                /** @description Words to search for in the product name, brand and the stores' own names for it; each word must start a word, accents and case are ignored. */
                q?: string;
                /** @description Only products listed by this store (store code, any case). */
                store?: string;
                /** @description Only products that some store has in stock. */
                inStock?: boolean;
                page?: number;
                pageSize?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PagedResultOfProductSummary"];
                };
            };
            /** @description Bad Request */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["HttpValidationProblemDetails"];
                };
            };
        };
    };
    GetProduct: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductDetail"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    GetProductHistory: {
        parameters: {
            query?: {
                /** @description Only snapshots from this time on (the last one before it is included, so lines start at 'from'). */
                from?: string;
                /** @description Only snapshots up to this time. */
                to?: string;
            };
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductHistory"];
                };
            };
            /** @description Bad Request */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["HttpValidationProblemDetails"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    GetChanges: {
        parameters: {
            query?: {
                /** @description Only changes at or after this time. Defaults to 7 days ago; at most 90 days back. */
                since?: string;
                /** @description Only changes at this store (store code, any case). */
                store?: string;
                /** @description Only changes of this kind. */
                kind?: components["schemas"]["ChangeKind"];
                page?: number;
                pageSize?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PagedResultOfChangeDto"];
                };
            };
            /** @description Bad Request */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["HttpValidationProblemDetails"];
                };
            };
        };
    };
    Login: {
        parameters: {
            query?: {
                /** @description Same-origin path to return to after sign-in, e.g. /products/12. Defaults to /. */
                returnUrl?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Found */
            302: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Bad Request */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["HttpValidationProblemDetails"];
                };
            };
        };
    };
    Logout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unsupported Media Type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    GetMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MeDto"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    GetWatchlist: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WatchlistItemDto"][];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    FollowItem: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["FollowRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WatchlistItemDto"];
                };
            };
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WatchlistItemDto"];
                };
            };
            /** @description Bad Request */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["HttpValidationProblemDetails"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Unsupported Media Type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    UnfollowItem: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Unsupported Media Type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    UpdateWatchlistItem: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateWatchlistItemRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WatchlistItemDto"];
                };
            };
            /** @description Bad Request */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["HttpValidationProblemDetails"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Unsupported Media Type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    GetNotifications: {
        parameters: {
            query?: {
                /** @description Only unread notifications. */
                unreadOnly?: boolean;
                page?: number;
                pageSize?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PagedResultOfNotificationDto"];
                };
            };
            /** @description Bad Request */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["HttpValidationProblemDetails"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    GetUnreadNotificationCount: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UnreadCountDto"];
                };
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    MarkNotificationRead: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Not Found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Unsupported Media Type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    MarkAllNotificationsRead: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Unauthorized */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /** @description Unsupported Media Type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
}
