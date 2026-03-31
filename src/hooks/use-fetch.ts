import { useState, useEffect } from "react";

interface useFetchResponse<T> {
    data: T | null;
    isLoading: boolean;
    isError: boolean;
    error: string | null;
}

export const useFetch = <T>(url: string): useFetchResponse<T> => {
    const [data,      setData]      = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isError,   setIsError]   = useState<boolean>(false);
    const [error,     setError]     = useState<string | null>(null);

    const fetchData = async (fetchUrl: string) => {
        if (!fetchUrl || fetchUrl.includes("undefined")) return;
        try {
            setIsLoading(true);
            setIsError(false);
            setError(null);
            const response = await fetch(fetchUrl);
            if (!response.ok) {
                setIsError(true);
                setError(`Request failed: ${response.status}`);
                return;
            }
            const apiData: T = await response.json();
            setData(apiData);
        } catch (err) {
            setIsError(true);
            setError(err instanceof Error ? err.message : "Unknown error");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData(url);
    }, [url]);

    return { isLoading, isError, error, data };
};
