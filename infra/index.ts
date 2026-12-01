import { useNanoapp } from "@jorgeluizalvesparra/nanoapp";

export = async () => {
  const { cdn, pulumi } = await useNanoapp({
    // nodeVersion: 24,
    timezone: "America/Sao_Paulo",
  });
  return { cdnUrl: cdn?.url, ...pulumi.export };
};
