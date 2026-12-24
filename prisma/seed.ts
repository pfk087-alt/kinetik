import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const palette = {
  black: { name: "Negro", hex: "#0B0F14" },
  white: { name: "Blanco", hex: "#F4F5F2" },
  grey: { name: "Gris niebla", hex: "#9CA3AF" },
  volt: { name: "Volt", hex: "#C8FF3D" },
  orange: { name: "Naranja", hex: "#FF5A1F" },
  navy: { name: "Azul marino", hex: "#12233F" },
  red: { name: "Rojo", hex: "#B91C1C" },
  forest: { name: "Verde bosque", hex: "#14532D" },
};

const sizes = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

const products = [
  {
    slug: "apex-performance-tee",
    name: "Apex Performance Tee",
    category: "tshirt",
    description:
      "Nuestra camiseta técnica de referencia. Tejido de 135 g/m² con microperforaciones que evacuan el sudor, costuras planas antiroce y un corte que se mueve contigo. Personaliza el pecho, la espalda o las mangas y crea tu propia equipación.",
    basePriceCents: 2990,
    costCents: 1190,
    compareAtCents: 3590,
    primaryColor: "#0B0F14",
    colors: [palette.black, palette.white, palette.volt, palette.navy],
    models: ["Regular", "Slim", "Oversize"],
    features: ["Tejido técnico 135 g/m²", "Secado rápido y anti-olor", "Costuras planas", "Impresión DTG de alta durabilidad"],
    badge: "Best seller",
    featured: true,
    sortOrder: 1,
  },
  {
    slug: "apex-compression-long-sleeve",
    name: "Apex Compression Long Sleeve",
    category: "compression",
    description:
      "Segunda piel de compresión graduada que acompaña cada repetición. Malla elástica de 220 g/m², paneles de ventilación en la espalda y puños anatómicos. Tu diseño se imprime con elasticidad total para que no se agriete.",
    basePriceCents: 4990,
    costCents: 2150,
    primaryColor: "#0B0F14",
    colors: [palette.black, palette.navy, palette.grey, palette.forest],
    models: ["Pro Fit", "Regular"],
    features: ["Compresión graduada", "Malla elástica 4-way stretch", "Paneles de ventilación", "Impresión flexible"],
    badge: "Pro",
    featured: true,
    sortOrder: 2,
  },
  {
    slug: "core-heavy-hoodie",
    name: "Core Heavy Hoodie",
    category: "hoodie",
    description:
      "Felpa pesada de 400 g/m² con interior perchado, capucha doble y bolsillo canguro. La base perfecta para el streetwear deportivo de tu equipo. Bordado o impresión de gran formato en cuerpo y mangas.",
    basePriceCents: 6990,
    costCents: 3290,
    compareAtCents: 7990,
    primaryColor: "#1A222C",
    colors: [palette.black, palette.grey, palette.navy, palette.white],
    models: ["Oversize", "Regular"],
    features: ["Felpa 400 g/m²", "Capucha doble capa", "Bolsillo canguro", "Acabado premium"],
    badge: "Premium",
    featured: true,
    sortOrder: 3,
  },
  {
    slug: "velocity-training-shorts",
    name: "Velocity Training Shorts",
    category: "shorts",
    description:
      "Bermudas de entrenamiento de 7 pulgadas con forro interior de compresión, cintura elástica con cordón y bolsillo trasero con cremallera. Ligeras, resistentes y diseñadas para entrenar sin distracciones.",
    basePriceCents: 3490,
    costCents: 1450,
    primaryColor: "#0B0F14",
    colors: [palette.black, palette.navy, palette.orange, palette.grey],
    models: ["Regular", "Slim"],
    features: ["Forro interior de compresión", "Tejido ripstop ligero", "Bolsillo con cremallera", "Cintura ajustable"],
    badge: null,
    featured: true,
    sortOrder: 4,
  },
  {
    slug: "contour-high-waist-leggings",
    name: "Contour High-Waist Leggings",
    category: "leggings",
    description:
      "Leggings de cintura alta con tejido de compresión suave y efecto sculpt. Sin transparencias, con costuras ergonómicas y bolsillo oculto en la cintura. Personaliza la pierna o la cintura con tu marca.",
    basePriceCents: 4490,
    costCents: 1890,
    primaryColor: "#0B0F14",
    colors: [palette.black, palette.forest, palette.navy, palette.grey],
    models: ["Pro Fit", "Regular"],
    features: ["Cintura alta sculpt", "Tejido opaco 4-way stretch", "Bolsillo oculto", "Costuras ergonómicas"],
    badge: "Nuevo",
    featured: true,
    sortOrder: 5,
  },
  {
    slug: "endurance-training-long-sleeve",
    name: "Endurance Training Long Sleeve",
    category: "training",
    description:
      "Capa técnica de manga larga con pulgares y paneles de malla. Ideal para running, fitness y deportes de raqueta. La impresión se integra en el tejido sin rigidez para que entrenes sin límites.",
    basePriceCents: 4290,
    costCents: 1790,
    primaryColor: "#12233F",
    colors: [palette.black, palette.navy, palette.volt, palette.grey],
    models: ["Regular", "Slim"],
    features: ["Puños con pulgar", "Paneles de malla", "Protección UPF 30", "Impresión elástica"],
    badge: null,
    featured: false,
    sortOrder: 6,
  },
  {
    slug: "matchday-pro-kit",
    name: "Matchday Pro Kit",
    category: "kit",
    description:
      "Equipación profesional para clubes: camiseta de juego, pantalón y medias coordinados. Tejido jacquard transpirable, escudo personalizable y nombres y dorsales incluidos. Pide una muestra de color antes de lanzar tu colección.",
    basePriceCents: 5490,
    costCents: 2390,
    primaryColor: "#C8FF3D",
    colors: [palette.volt, palette.black, palette.red, palette.navy],
    models: ["Regular", "Pro Fit"],
    features: ["Kit completo 3 piezas", "Nombres y dorsales incluidos", "Tejido jacquard", "Escudo personalizado"],
    badge: "Equipos",
    featured: true,
    sortOrder: 7,
  },
  {
    slug: "oversize-club-tee",
    name: "Oversize Club Tee",
    category: "tshirt",
    description:
      "Camiseta oversize de algodón orgánico pesado para el día a día. Cuello acanalado reforzado, hombros caídos y un caído perfecto. La tela ideal para tus gráficos más atrevidos.",
    basePriceCents: 3290,
    costCents: 1390,
    primaryColor: "#F4F5F2",
    colors: [palette.white, palette.black, palette.grey, palette.orange],
    models: ["Oversize"],
    features: ["Algodón orgánico 240 g/m²", "Corte oversize", "Cuello reforzado", "Impresión de gran formato"],
    badge: null,
    featured: false,
    sortOrder: 8,
  },
  {
    slug: "sprint-2-in-1-shorts",
    name: "Sprint 2-in-1 Shorts",
    category: "shorts",
    description:
      "Shorts 2 en 1 de competición: capa exterior ultraligera y malla interior de sujeción. Apertura lateral para máxima zancada y cintura de perfil bajo. Diseñados para bajar marcas.",
    basePriceCents: 3990,
    costCents: 1690,
    primaryColor: "#0B0F14",
    colors: [palette.black, palette.volt, palette.navy],
    models: ["Pro Fit", "Slim"],
    features: ["Doble capa 2 en 1", "Malla de sujeción", "Apertura lateral", "Ultraligero 95 g"],
    badge: null,
    featured: false,
    sortOrder: 9,
  },
];

const demoOrders = [
  {
    orderNumber: "KNT-DEMO-0001",
    email: "lucia.martin@example.com",
    customerName: "Lucía Martín",
    status: "IN_PRODUCTION",
    paymentStatus: "PAID",
    subtotalCents: 17410,
    shippingCents: 0,
    taxCents: 3656,
    totalCents: 21066,
    costCents: 6210,
    daysAgo: 2,
    tracking: null as string | null,
    items: [
      { name: "Apex Performance Tee", category: "tshirt", size: "M", color: "Negro", colorHex: "#0B0F14", model: "Regular", quantity: 4, unitPriceCents: 3480, costCents: 1190 },
      { name: "Velocity Training Shorts", category: "shorts", size: "M", color: "Naranja", colorHex: "#FF5A1F", model: "Regular", quantity: 1, unitPriceCents: 3490, costCents: 1450 },
    ],
  },
  {
    orderNumber: "KNT-DEMO-0002",
    email: "team.nordic@example.com",
    customerName: "Nordic Run Club",
    status: "SHIPPED",
    paymentStatus: "PAID",
    subtotalCents: 29880,
    shippingCents: 0,
    taxCents: 6275,
    totalCents: 36155,
    costCents: 11340,
    daysAgo: 6,
    tracking: "KNTDEMO88213",
    items: [
      { name: "Endurance Training Long Sleeve", category: "training", size: "L", color: "Volt", colorHex: "#C8FF3D", model: "Regular", quantity: 5, unitPriceCents: 4780, costCents: 1790 },
      { name: "Matchday Pro Kit", category: "kit", size: "L", color: "Azul marino", colorHex: "#12233F", model: "Regular", quantity: 1, unitPriceCents: 5980, costCents: 2390 },
    ],
  },
  {
    orderNumber: "KNT-DEMO-0003",
    email: "marc.oliver@example.com",
    customerName: "Marc Oliver",
    status: "DELIVERED",
    paymentStatus: "PAID",
    subtotalCents: 8270,
    shippingCents: 0,
    taxCents: 1737,
    totalCents: 10007,
    costCents: 3280,
    daysAgo: 14,
    tracking: "KNTDEMO77341",
    items: [
      { name: "Contour High-Waist Leggings", category: "leggings", size: "S", color: "Verde bosque", colorHex: "#14532D", model: "Pro Fit", quantity: 1, unitPriceCents: 4980, costCents: 1890 },
      { name: "Oversize Club Tee", category: "tshirt", size: "L", color: "Blanco", colorHex: "#F4F5F2", model: "Oversize", quantity: 1, unitPriceCents: 3290, costCents: 1390 },
    ],
  },
];

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@kinetik.com").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error(
      "SEED_ADMIN_PASSWORD no está definida: el seed no crea el admin sin una contraseña explícita. " +
        "Defínela en el entorno (ver .env.example) y vuelve a ejecutar el seed."
    );
  }
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: "Admin KINETIK",
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "ADMIN",
    },
    update: { role: "ADMIN" },
  });
  void admin;

  // Cuenta demo: solo se crea si SEED_DEMO_PASSWORD está definida.
  // En producción la recomendación es no definirla (la cuenta demo no existirá).
  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  if (demoPassword) {
    await prisma.user.upsert({
      where: { email: "demo@kinetik.com" },
      create: {
        email: "demo@kinetik.com",
        name: "Cliente Demo",
        passwordHash: await bcrypt.hash(demoPassword, 12),
        role: "CUSTOMER",
      },
      update: {},
    });
  }

  for (const product of products) {
    const data = {
      ...product,
      currency: "EUR",
      sizes: JSON.stringify(sizes),
      colors: JSON.stringify(product.colors),
      models: JSON.stringify(product.models),
      features: JSON.stringify(product.features),
      badge: product.badge ?? null,
      compareAtCents: product.compareAtCents ?? null,
      customizable: true,
      active: true,
      providerKey: "printful",
      providerProductId: null,
      providerVariants: "{}",
    };
    await prisma.product.upsert({
      where: { slug: product.slug },
      create: data,
      update: data,
    });
  }

  await prisma.setting.upsert({
    where: { key: "pricing" },
    create: {
      key: "pricing",
      value: JSON.stringify({
        currency: "EUR",
        pricingMode: "catalog",
        marginPercent: 55,
        customizationFeeCents: 490,
        personalizationCostCents: 250,
        sizeUpchargeCents: 200,
        shippingCents: 495,
        freeShippingThresholdCents: 10000,
        taxPercent: 21,
        volumeDiscounts: [
          { minQty: 5, percent: 5 },
          { minQty: 10, percent: 10 },
          { minQty: 25, percent: 15 },
        ],
      }),
    },
    update: {},
  });

  await prisma.setting.upsert({
    where: { key: "fulfillment" },
    create: {
      key: "fulfillment",
      value: JSON.stringify({
        testMode: !process.env.PRINTFUL_API_KEY || process.env.PRINTFUL_TEST_MODE !== "false",
        autoFulfill: true,
        provider: "printful",
      }),
    },
    update: {},
  });

  // Pedidos demo: solo se crean con SEED_DEMO_DATA="true" (pensado para local).
  // Por defecto (variable ausente) no se crea ningún pedido ficticio.
  const seedDemoData = process.env.SEED_DEMO_DATA === "true";
  if (seedDemoData) {
    const demoUser = await prisma.user.findUnique({ where: { email: "demo@kinetik.com" } });

    for (const demo of demoOrders) {
    const existing = await prisma.order.findUnique({ where: { orderNumber: demo.orderNumber } });
    if (existing) continue;
    const createdAt = new Date(Date.now() - demo.daysAgo * 24 * 60 * 60 * 1000);
    const address = {
      firstName: demo.customerName.split(" ")[0],
      lastName: demo.customerName.split(" ").slice(1).join(" ") || "—",
      line1: "Carrer de la Marina 120",
      line2: "",
      city: "Barcelona",
      postalCode: "08013",
      country: "ES",
      state: "Barcelona",
      phone: "+34 600 000 000",
    };
    const order = await prisma.order.create({
      data: {
        orderNumber: demo.orderNumber,
        accessToken: `demo-${demo.orderNumber.toLowerCase()}-token`,
        userId: demo.orderNumber === "KNT-DEMO-0001" ? demoUser?.id : null,
        email: demo.email,
        customerName: demo.customerName,
        phone: "+34 600 000 000",
        status: demo.status,
        paymentStatus: demo.paymentStatus,
        paymentProvider: "test",
        subtotalCents: demo.subtotalCents,
        shippingCents: demo.shippingCents,
        taxCents: demo.taxCents,
        totalCents: demo.totalCents,
        costCents: demo.costCents,
        discountCents: 0,
        currency: "EUR",
        shippingAddress: JSON.stringify(address),
        billingAddress: JSON.stringify(address),
        notes: "[DEMO] Pedido de demostración creado por el seed. No representa una venta real.",
        paidAt: createdAt,
        createdAt,
        updatedAt: createdAt,
        events: {
          create: [
            { status: "PAID", message: "Pago confirmado (modo prueba, datos de demostración).", createdAt },
            {
              status: demo.status,
              message:
                demo.status === "SHIPPED"
                  ? "Envío creado. Seguimiento: KNTDEMO88213"
                  : demo.status === "DELIVERED"
                    ? "Pedido entregado."
                    : "Orden de producción creada.",
              createdAt,
            },
          ],
        },
        items: {
          create: demo.items.map((item) => {
            const product = products.find((p) => p.name === item.name);
            const lineTotal = (item.unitPriceCents + 0) * item.quantity;
            return {
              productId: null,
              name: item.name,
              category: item.category,
              size: item.size,
              color: item.color,
              colorHex: item.colorHex,
              model: item.model,
              quantity: item.quantity,
              unitPriceCents: item.unitPriceCents,
              personalizationCents: 0,
              lineTotalCents: lineTotal,
              costCents: item.costCents * item.quantity,
              providerVariantId: null,
              snapshot: JSON.stringify({
                productName: item.name,
                productSlug: product?.slug,
                category: item.category,
                size: item.size,
                model: item.model,
                color: item.color,
                colorHex: item.colorHex,
                personalized: false,
                design: null,
              }),
              printFiles: "{}",
            };
          }),
        },
      },
    });

    if (demo.status === "IN_PRODUCTION" || demo.status === "SHIPPED" || demo.status === "DELIVERED") {
      await prisma.fulfillment.create({
        data: {
          orderId: order.id,
          provider: "printful",
          externalId: `TEST-${demo.orderNumber}`,
          status: demo.status === "IN_PRODUCTION" ? "IN_PROGRESS" : demo.status === "SHIPPED" ? "SHIPPED" : "DELIVERED",
          mode: "test",
          carrier: demo.tracking ? "KINETIK TEST LOGISTICS" : null,
          trackingNumber: demo.tracking,
          raw: JSON.stringify({ demo: true }),
          createdAt,
          updatedAt: createdAt,
        },
      });
    }
    }
  }

  // Resumen sin credenciales: nunca se imprimen contraseñas en consola.
  console.log("Seed completado");
  console.log(`Admin: ${adminEmail}`);
  console.log(demoPassword ? "Cuenta demo: demo@kinetik.com (creada)" : "Cuenta demo: no creada (sin SEED_DEMO_PASSWORD)");
  console.log(`Productos: ${products.length}`);
  console.log(`Pedidos demo: ${seedDemoData ? demoOrders.length : 0}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
