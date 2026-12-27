async function fetchData(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
}

export const fetchRows = async <Row>(url: string): Promise<Row[]> => (await fetchData(url)).json();

export const fetchBytes = async (url: string): Promise<ArrayBuffer> => (await fetchData(url)).arrayBuffer();
