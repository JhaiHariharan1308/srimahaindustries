import type { DatabaseSync } from "node:sqlite";

export function insertImages(
  db: DatabaseSync,
  productId: number,
  name: string,
  images: Array<{ url: string; is_360: number }>
) {
  const stmt = db.prepare(
    "INSERT INTO product_images (product_id, image_url, alt_text, is_primary, is_360, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
  );
  images.forEach((img, i) => {
    stmt.run(productId, img.url, `${name} - View ${i + 1}`, i === 0 ? 1 : 0, img.is_360, i);
  });
}
