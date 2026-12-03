export const onRequestGet: PagesFunction<{ ASSETS: Fetcher }> = async ({
  request,
  env,
}) => {
  const url = new URL("/room.html", request.url);
  return env.ASSETS.fetch(url);
};
