export const redirectWithQueryParam = (query: Record<string, any>, redirectPath: string) => {
  const queryString = new URLSearchParams(query as Record<string, string>).toString();

  return queryString ? `${redirectPath}?${queryString}` : redirectPath;
};

