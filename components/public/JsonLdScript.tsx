export function JsonLdScript({ schemas }: { schemas: Record<string, unknown>[] }) {
  if (!schemas || schemas.length === 0) return null;
  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
    </>
  );
}
