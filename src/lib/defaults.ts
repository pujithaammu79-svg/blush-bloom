import { Category, GalleryItem, Product, StoreSettings, Testimonial } from '../types';

export const SAMPLE_BOUQUET_IMAGES = {
  sunflower: '/assets/aistudio/bday1_b86b39d6.jpeg',
  crimsonLily: '/assets/aistudio/bday2_cd058ae0.jpeg',
  ivoryBurgundy: '/assets/aistudio/bday3_ddf9c0e7.jpeg',
  royalBlueTulip: '/assets/aistudio/wed1_f3f82d63.jpeg',
  azureFloral: '/assets/aistudio/wed2_77230e21.jpeg',
  skyBlueTeddy: '/assets/aistudio/wed3_af0f839f.jpeg',
  lavenderLily: '/assets/aistudio/spl1_61d16651.jpeg',
  mochaCream: '/assets/aistudio/spl2_ad6e58ac.jpeg',
  blushTulip: '/assets/aistudio/spl3_b637bf7b.jpeg',
} as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || '917416175200',
  instagramUsername: (import.meta.env.VITE_INSTAGRAM_USERNAME as string | undefined) || '',
  businessEmail: (import.meta.env.VITE_BUSINESS_EMAIL as string | undefined) || '',
  businessLocation: (import.meta.env.VITE_BUSINESS_LOCATION as string | undefined) || '',
  currencySymbol: (import.meta.env.VITE_CURRENCY_SYMBOL as string | undefined) || '₹',
  heroImages: [
    SAMPLE_BOUQUET_IMAGES.sunflower,
    SAMPLE_BOUQUET_IMAGES.crimsonLily,
    SAMPLE_BOUQUET_IMAGES.ivoryBurgundy,
  ],
  aboutImages: ['', ''],
  instagramImages: [
    SAMPLE_BOUQUET_IMAGES.sunflower,
    SAMPLE_BOUQUET_IMAGES.crimsonLily,
    SAMPLE_BOUQUET_IMAGES.ivoryBurgundy,
    SAMPLE_BOUQUET_IMAGES.royalBlueTulip,
    SAMPLE_BOUQUET_IMAGES.azureFloral,
    SAMPLE_BOUQUET_IMAGES.skyBlueTeddy,
  ],
};

export const STARTER_CATEGORIES: Omit<Category, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'birthday-bouquets',
    name: 'Birthday Bouquets',
    slug: 'birthday-bouquets',
    description: 'Vibrant handcrafted keepsake bouquets made to brighten birthday celebrations.',
    sortOrder: 0,
  },
  {
    id: 'anniversary-bouquets',
    name: 'Anniversary Bouquets',
    slug: 'anniversary-bouquets',
    description: 'Signature handcrafted keepsake bouquets tailored for anniversaries, milestones, and romantic surprises.',
    sortOrder: 1,
  },
  {
    id: 'special-bouquets',
    name: 'Special Bouquets',
    slug: 'special-bouquets',
    description: 'Curated signature arrangements crafted with rare palettes, pearl accents, and boutique finishing.',
    sortOrder: 2,
  },
  {
    id: 'rose-bouquets',
    name: 'Rose Bouquets',
    slug: 'rose-bouquets',
    description: 'Hand-rolled pipe-cleaner roses in blush, ivory, crimson, and custom palettes.',
    sortOrder: 3,
  },
  {
    id: 'tulip-bouquets',
    name: 'Tulip Bouquets',
    slug: 'tulip-bouquets',
    description: 'Soft sculpted tulips wrapped in delicate kraft or blush bouquet paper.',
    sortOrder: 4,
  },
  {
    id: 'sunflower-bouquets',
    name: 'Sunflower Bouquets',
    slug: 'sunflower-bouquets',
    description: 'Warm, cheerful sunflowers crafted to stay bright season after season.',
    sortOrder: 5,
  },
  {
    id: 'mixed-flower-bouquets',
    name: 'Mixed Flower Bouquets',
    slug: 'mixed-flower-bouquets',
    description: 'Thoughtfully composed blends of roses, daisies, tulips, and botanical fillers.',
    sortOrder: 6,
  },
  {
    id: 'mini-bouquets',
    name: 'Mini Bouquets',
    slug: 'mini-bouquets',
    description: 'Petite keepsake arrangements ideal for thoughtful surprises and party favors.',
    sortOrder: 7,
  },
  {
    id: 'premium-bouquets',
    name: 'Premium Bouquets',
    slug: 'premium-bouquets',
    description: 'Full statement bouquets with layered wrapping, satin ribbon, and keepsake finish.',
    sortOrder: 8,
  },
  {
    id: 'custom-bouquets',
    name: 'Custom Bouquets',
    slug: 'custom-bouquets',
    description: 'One-of-a-kind arrangements crafted around your favourite blooms and colours.',
    sortOrder: 9,
  },
];

// Birthday sample bouquets & Anniversary sample bouquets using the user's real uploaded photographs
export const STARTER_PRODUCTS: Omit<Product, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'golden-sunflower-bundle',
    name: 'Sunflower & Daisy Kraft Bouquet',
    categoryId: 'birthday-bouquets',
    categoryName: 'Birthday Bouquets',
    shortDescription:
      'Cheerful golden pipe-cleaner sunflowers paired with ivory daisies, olive leaves, vintage newsprint, and copper satin ribbon.',
    fullDescription:
      'A radiant handcrafted sunflower bouquet layered in warm kraft paper with a vintage newsprint accent, velvety olive foliage, dainty white daisies, and a hand-tied copper and gold satin bow. Built to stay bright for years.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.sunflower,
    galleryUrls: [],
    stemsInfo: 'Birthday sample · 2 sunflowers, 3 daisies',
    featured: true,
    available: true,
    sortOrder: 1,
  },
  {
    id: 'signature-grand-bouquet',
    name: 'Crimson Velvet Lily Bouquet',
    categoryId: 'birthday-bouquets',
    categoryName: 'Birthday Bouquets',
    shortDescription:
      'A dramatic, lush arrangement of deep burgundy-red velvet lilies with delicate pearl stamens in sleek black and gold wrap.',
    fullDescription:
      'Designed to make an unforgettable statement, this full-bodied bouquet brings together handcrafted crimson pipe-cleaner lilies with fine white pearl-tipped stamens, nestled in black matte wrapping with metallic gold trim and a burgundy ribbon.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.crimsonLily,
    galleryUrls: [],
    stemsInfo: 'Birthday sample · Statement velvet lilies',
    featured: true,
    available: true,
    sortOrder: 2,
  },
  {
    id: 'garden-mixed-harmony',
    name: 'Ivory & Burgundy Mixed Bouquet',
    categoryId: 'birthday-bouquets',
    categoryName: 'Birthday Bouquets',
    shortDescription:
      'Deep wine tulips, ivory lilies, and miniature blossoms wrapped in pleated white tulle and cream gold-bordered paper.',
    fullDescription:
      'An editorial blend of rich burgundy tulips, ivory lilies, and dainty accent flowers finished with soft ruffled white mesh tulle, gold-framed cream boutique paper, and a silky white ribbon bow.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.ivoryBurgundy,
    galleryUrls: [],
    stemsInfo: 'Birthday sample · Mixed tulips & lilies',
    featured: true,
    available: true,
    sortOrder: 3,
  },
  {
    id: 'royal-blue-anniversary-bouquet',
    name: 'Royal Blue Velvet Bouquet',
    categoryId: 'anniversary-bouquets',
    categoryName: 'Anniversary Bouquets',
    shortDescription:
      'Deep cobalt pipe-cleaner tulips and velvet lilies accented with delicate green buds in matte black boutique wrap.',
    fullDescription:
      'A bold, regal anniversary keepsake bouquet handcrafted from royal blue tulips and plush five-petal lilies with fine cream centers, framed by airy green bud sprigs, sleek black matte paper, and a matching satin ribbon.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.royalBlueTulip,
    galleryUrls: [],
    stemsInfo: 'Anniversary sample · Blue tulips & lilies',
    featured: true,
    available: true,
    sortOrder: 4,
  },
  {
    id: 'azure-pearl-anniversary-bouquet',
    name: 'Azure & Navy Floral Bouquet',
    categoryId: 'anniversary-bouquets',
    categoryName: 'Anniversary Bouquets',
    shortDescription:
      'Powder-blue and navy sculpted blooms paired with pearl lace trim, cream gold-bordered wrap, and a royal blue bow.',
    fullDescription:
      'A serene pairing of sky-blue edged lilies, a deep navy tulip, and an accent daisy bloom wrapped in crisp ivory gold-edged paper with scalloped pearl lace trim and a glossy royal blue satin ribbon.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.azureFloral,
    galleryUrls: [],
    stemsInfo: 'Anniversary sample · Azure lilies & navy tulip',
    featured: true,
    available: true,
    sortOrder: 5,
  },
  {
    id: 'sky-blue-keepsake-bouquet',
    name: 'Sky Blue Keepsake & Teddy Bouquet',
    categoryId: 'anniversary-bouquets',
    categoryName: 'Anniversary Bouquets',
    shortDescription:
      'Soft sky-blue plush teddy nestled among royal-blue tulips, powder-blue lilies, and a handcrafted white heart accent.',
    fullDescription:
      'An endearing keepsake bouquet crafted with royal-blue tulips, shimmering light-blue lilies, dainty filler blossoms, a fluffy white pipe-cleaner heart, and a soft baby-blue teddy bear tied with pale blue satin ribbon.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.skyBlueTeddy,
    galleryUrls: [],
    stemsInfo: 'Anniversary sample · Teddy & blue floral wrap',
    featured: true,
    available: true,
    sortOrder: 6,
  },
  {
    id: 'lavender-lily-special-bouquet',
    name: 'Lavender Lily & Sprig Bouquet',
    categoryId: 'special-bouquets',
    categoryName: 'Special Bouquets',
    shortDescription:
      'Soft lilac pipe-cleaner lilies paired with violet lavender sprigs, ruffled white tulle, and lilac satin wrap.',
    fullDescription:
      'A serene pastel arrangement uniting handcrafted lilac lilies with delicate yellow stamens and tall violet lavender stems, wrapped in crisp white tulle, matte lilac boutique paper, and a silky bow.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.lavenderLily,
    galleryUrls: [],
    stemsInfo: 'Special sample · Lilies & lavender sprigs',
    featured: true,
    available: true,
    sortOrder: 7,
  },
  {
    id: 'mocha-cream-special-bouquet',
    name: 'Mocha & Cream Pearl Bouquet',
    categoryId: 'special-bouquets',
    categoryName: 'Special Bouquets',
    shortDescription:
      'Warm espresso-brown and ivory lilies, daisies, and tulips framed with sheer tulle and draped pearl strands.',
    fullDescription:
      'An elevated neutral-palette bouquet blending handcrafted chocolate-brown and cream lilies, daisies, tulips, and botanical sprigs wrapped in caramel and ivory paper with pleated sheer mesh, delicate pearl draping, and a dual satin bow.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.mochaCream,
    galleryUrls: [],
    stemsInfo: 'Special sample · Neutral luxe with pearls',
    featured: true,
    available: true,
    sortOrder: 8,
  },
  {
    id: 'blush-tulip-special-bouquet',
    name: 'Blush Pink Tulip Bouquet',
    categoryId: 'special-bouquets',
    categoryName: 'Special Bouquets',
    shortDescription:
      'Plush pastel pink pipe-cleaner tulips with velvety green leaves wrapped in dusty blush paper and satin ribbon.',
    fullDescription:
      'A timeless Blush & Bloom signature bouquet of softly sculpted pink tulips and deep green chenille leaves cradled in white inner tissue, dusty-rose boutique wrapping, and a matching satin ribbon bow.',
    price: 0,
    priceLabel: 'Price on request',
    imageUrl: SAMPLE_BOUQUET_IMAGES.blushTulip,
    galleryUrls: [],
    stemsInfo: 'Special sample · Full blush tulip wrap',
    featured: true,
    available: true,
    sortOrder: 9,
  },
];

export const STARTER_GALLERY: Omit<GalleryItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'gallery-slot-1',
    title: 'Sunflower & Daisy Kraft Wrap',
    caption: 'Golden pipe-cleaner sunflowers with white daisies and warm satin ribbon.',
    categoryName: 'Birthday · Sunflower Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.sunflower,
    aspectRatio: 'portrait',
    sortOrder: 1,
  },
  {
    id: 'gallery-slot-2',
    title: 'Crimson Velvet Lily Statement',
    caption: 'Rich burgundy-red handmade lilies wrapped in sleek black paper with gold borders.',
    categoryName: 'Birthday · Premium Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.crimsonLily,
    aspectRatio: 'portrait',
    sortOrder: 2,
  },
  {
    id: 'gallery-slot-3',
    title: 'Ivory & Burgundy Mixed Bouquet',
    caption: 'Wine tulips, cream lilies, and pleated tulle ribbon wrap for special celebrations.',
    categoryName: 'Birthday · Mixed Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.ivoryBurgundy,
    aspectRatio: 'portrait',
    sortOrder: 3,
  },
  {
    id: 'gallery-slot-4',
    title: 'Royal Blue Velvet Bouquet',
    caption: 'Deep cobalt tulips and lilies framed in sleek matte black wrapping.',
    categoryName: 'Anniversary Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.royalBlueTulip,
    aspectRatio: 'portrait',
    sortOrder: 4,
  },
  {
    id: 'gallery-slot-5',
    title: 'Azure & Navy Floral Bouquet',
    caption: 'Powder-blue and navy sculpted flowers finished with pearl lace and satin bow.',
    categoryName: 'Anniversary Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.azureFloral,
    aspectRatio: 'portrait',
    sortOrder: 5,
  },
  {
    id: 'gallery-slot-6',
    title: 'Sky Blue Keepsake & Teddy Bouquet',
    caption: 'Royal-blue tulips, plush teddy centerpiece, and handmade heart accent.',
    categoryName: 'Anniversary Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.skyBlueTeddy,
    aspectRatio: 'portrait',
    sortOrder: 6,
  },
  {
    id: 'gallery-slot-7',
    title: 'Lavender Lily & Sprig Bouquet',
    caption: 'Handcrafted lilac lilies with violet lavender stems and soft tulle.',
    categoryName: 'Special Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.lavenderLily,
    aspectRatio: 'portrait',
    sortOrder: 7,
  },
  {
    id: 'gallery-slot-8',
    title: 'Mocha & Cream Pearl Bouquet',
    caption: 'Espresso and ivory floral composition finished with draped pearl strands.',
    categoryName: 'Special Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.mochaCream,
    aspectRatio: 'portrait',
    sortOrder: 8,
  },
  {
    id: 'gallery-slot-9',
    title: 'Blush Pink Tulip Bouquet',
    caption: 'Soft pastel pink chenille tulips wrapped in dusty-rose paper and satin bow.',
    categoryName: 'Special Bouquets',
    imageUrl: SAMPLE_BOUQUET_IMAGES.blushTulip,
    aspectRatio: 'portrait',
    sortOrder: 9,
  },
];

// Explicitly marked sample placeholders — NOT fake customer reviews
export const STARTER_TESTIMONIALS: Omit<Testimonial, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'sample-note-1',
    customerName: 'Sample Customer Note 1',
    review:
      'This is a clearly marked placeholder slot. Replace this with a genuine love note from a Blush & Bloom customer inside the Admin Dashboard.',
    rating: 5,
    photoUrl: '',
    occasion: 'Birthday Gift (Placeholder)',
    isSample: true,
    sortOrder: 1,
  },
  {
    id: 'sample-note-2',
    customerName: 'Sample Customer Note 2',
    review:
      'Add authentic customer feedback about your handmade bouquets, custom colours, and wrapping details here anytime via /admin.',
    rating: 5,
    photoUrl: '',
    occasion: 'Anniversary Surprise (Placeholder)',
    isSample: true,
    sortOrder: 2,
  },
  {
    id: 'sample-note-3',
    customerName: 'Sample Customer Note 3',
    review:
      'Share a third verified review here—or remove placeholder cards once real customer testimonials are ready.',
    rating: 5,
    photoUrl: '',
    occasion: 'Custom Order (Placeholder)',
    isSample: true,
    sortOrder: 3,
  },
];

export const HERO_SLOT_LABELS = [
  'Sunflower & Daisy Bouquet',
  'Crimson Velvet Lily Bouquet',
  'Ivory & Burgundy Mixed Bouquet',
];

export const ABOUT_SLOT_LABELS = [
  'Creator Portrait Photo',
  'Handmade Crafting Process Photo',
];
