import { v2 as cloudinary } from "cloudinary";
import "dotenv/config";

// .trim() jaga-jaga: nilai env yang di-paste manual di dashboard hosting kadang membawa spasi/newline tersembunyi.
const clean = (value) => (value || "").trim();

cloudinary.config({
  cloud_name: clean(process.env.CLOUDINARY_CLOUD_NAME),
  api_key: clean(process.env.CLOUDINARY_API_KEY),
  api_secret: clean(process.env.CLOUDINARY_API_SECRET),
  secure: true,
});

export const isCloudinaryConfigured = () =>
  Boolean(clean(process.env.CLOUDINARY_CLOUD_NAME) && clean(process.env.CLOUDINARY_API_KEY) && clean(process.env.CLOUDINARY_API_SECRET));

export default cloudinary;
