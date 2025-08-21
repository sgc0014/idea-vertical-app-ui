export const useStreamingRespons = () => {
  const startStream = async (url: string, options: RequestInit = {}) => {
    try {
      const response = await fetch(url, {
        ...options,
      });
      const reader = response.body?.getReader();
    } catch (error) {}
  };
};
