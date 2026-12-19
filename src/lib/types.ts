export type Property = {
  id: string;
  title: string;
  location: string;
  /** Price in PKR (rupees) */
  price: number;
  bedrooms: number;
  marla_size: number;
  property_type: string;
  description: string | null;
  image_url: string | null;
};

export type BookingInfo = {
  propertyTitle: string;
  preferredDate: string;
};
