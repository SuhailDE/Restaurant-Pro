import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';
import Category from './models/Category.js';
import Coupon from './models/Coupon.js';
import Food from './models/Food.js';
import Order from './models/Order.js';
import Payment from './models/Payment.js';
import Reservation from './models/Reservation.js';
import Review from './models/Review.js';
import TableSlot from './models/TableSlot.js';
import User from './models/User.js';

const IMG_PIZZA = '/src/assets/images/dish_woodfired_pizza_1795780402690.jpg';
const IMG_BURGER = '/src/assets/images/dish_truffle_burger_1795780400531.jpg';
const IMG_PASTA = '/src/assets/images/dish_pasta_ragu_1795780402804.jpg';
const IMG_SALMON = '/src/assets/images/dish_salmon_bowl_1795780402806.jpg';
const IMG_DESSERT = '/src/assets/images/dish_tiramisu_dessert_1795780403773.jpg';
const IMG_BEVERAGE = '/src/assets/images/dish_craft_beverage_1795780404045.jpg';

export async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments({});
  const existingFoods = await Food.countDocuments({});

  if (!force && existingUsers > 0 && existingFoods > 0) {
    return { skipped: true };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Food.deleteMany({}),
      Order.deleteMany({}),
      Reservation.deleteMany({}),
      Review.deleteMany({}),
      Coupon.deleteMany({}),
      Payment.deleteMany({}),
      TableSlot.deleteMany({}),
    ]);
  }

  const salt = await bcrypt.genSalt(10);
  const hashedDemoPassword = await bcrypt.hash(config.seedDemoPassword, salt);

  // 1 Admin, 2 Kitchen Staff, 5 Customers
  const admin = await User.create({
    name: 'Sophia Laurent',
    email: 'admin@restaurantpro.com',
    password: hashedDemoPassword,
    phone: '+1 (415) 555-0101',
    address: '420 Ember Oak Blvd, San Francisco, CA',
    role: 'admin',
  });

  await User.create([
    {
      name: 'Chef Marco Bellini',
      email: 'chef.marco@restaurantpro.com',
      password: hashedDemoPassword,
      phone: '+1 (415) 555-0102',
      address: 'Kitchen Pass Station 1',
      role: 'kitchen',
    },
    {
      name: 'Chef Elena Rostova',
      email: 'chef.elena@restaurantpro.com',
      password: hashedDemoPassword,
      phone: '+1 (415) 555-0103',
      address: 'Wood-Fired Hearth Station',
      role: 'kitchen',
    },
  ]);

  const customers = await User.create([
    {
      name: 'Alex Mercer',
      email: 'alex.mercer@example.com',
      password: hashedDemoPassword,
      phone: '+1 (415) 555-0144',
      address: '782 Valencia St, Apt 4B, San Francisco, CA',
      role: 'customer',
    },
    {
      name: 'Claire Vance',
      email: 'claire.vance@example.com',
      password: hashedDemoPassword,
      phone: '+1 (415) 555-0188',
      address: '1290 Pacific Ave, San Francisco, CA',
      role: 'customer',
    },
    {
      name: 'Daniel Kim',
      email: 'daniel.kim@example.com',
      password: hashedDemoPassword,
      phone: '+1 (415) 555-0192',
      address: '310 Townsend St, Suite 210, San Francisco, CA',
      role: 'customer',
    },
    {
      name: 'Priya Patel',
      email: 'priya.patel@example.com',
      password: hashedDemoPassword,
      phone: '+1 (415) 555-0177',
      address: '544 Hayes St, San Francisco, CA',
      role: 'customer',
    },
    {
      name: 'Lucas Moreau',
      email: 'lucas.moreau@example.com',
      password: hashedDemoPassword,
      phone: '+1 (415) 555-0163',
      address: '912 Divisadero St, San Francisco, CA',
      role: 'customer',
    },
  ]);

  // 6 Food Categories
  const categories = await Category.create([
    {
      name: 'Wood-Fired Pizza',
      slug: 'wood-fired-pizza',
      description: '72-hour naturally fermented sourdough baked at 850°F in oak fire.',
      image: IMG_PIZZA,
    },
    {
      name: 'Artisanal Burgers',
      slug: 'artisanal-burgers',
      description: 'Dry-aged Wagyu & heritage beef seared over cast iron with house brioche.',
      image: IMG_BURGER,
    },
    {
      name: 'Handmade Pasta',
      slug: 'handmade-pasta',
      description: 'Bronze-extruded fresh egg pasta folded daily with slow-simmered sauces.',
      image: IMG_PASTA,
    },
    {
      name: 'Coastal Bowls',
      slug: 'coastal-bowls',
      description: 'Wild-caught Pacific seafood, heirloom grains, and bright citrus glazes.',
      image: IMG_SALMON,
    },
    {
      name: 'Patisserie & Desserts',
      slug: 'patisserie-desserts',
      description: 'Classic Italian & French plated desserts prepared fresh every morning.',
      image: IMG_DESSERT,
    },
    {
      name: 'Botanical Bar',
      slug: 'botanical-bar',
      description: 'Zero-proof botanical spritzes, cold-pressed tonics, and craft infusions.',
      image: IMG_BEVERAGE,
    },
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  // 22 Food Items across 6 Categories
  const foods = await Food.create([
    {
      name: 'San Marzano Margherita',
      description: '72-hour sourdough crust, crushed DOP San Marzano tomatoes, fior di latte mozzarella, sweet basil, and cold-pressed Tuscan olive oil.',
      price: 19.5,
      category: catMap['Wood-Fired Pizza'],
      image: IMG_PIZZA,
      ingredients: ['Sourdough Flour', 'San Marzano Tomato', 'Buffalo Mozzarella', 'Fresh Basil', 'Extra Virgin Olive Oil'],
      isFeatured: true,
      rating: 4.9,
      numReviews: 2,
      orderCount: 142,
      prepTimeMinutes: 14,
      dietaryTags: ['Vegetarian'],
    },
    {
      name: 'Charred Diavola & Hot Honey',
      description: 'Crisp artisanal pepperoni cups, Calabrian chili oil, smoked provolone, wild oregano, and raw wildflower hot honey.',
      price: 22.0,
      category: catMap['Wood-Fired Pizza'],
      image: IMG_PIZZA,
      ingredients: ['Sourdough Crust', 'Artisan Pepperoni', 'Calabrian Chili', 'Smoked Provolone', 'Wildflower Honey'],
      isFeatured: true,
      rating: 4.8,
      numReviews: 1,
      orderCount: 118,
      prepTimeMinutes: 15,
      dietaryTags: ['Spicy'],
    },
    {
      name: 'Wild Mushroom & Fontina Bianca',
      description: 'Roasted chanterelles, cremini, fontina val d’Aosta, whipped garlic ricotta, thyme, and black truffle salt.',
      price: 23.5,
      category: catMap['Wood-Fired Pizza'],
      image: IMG_PIZZA,
      ingredients: ['Chanterelle Mushrooms', 'Fontina Cheese', 'Garlic Ricotta', 'Thyme', 'Truffle Salt'],
      isFeatured: false,
      rating: 4.7,
      numReviews: 0,
      orderCount: 74,
      prepTimeMinutes: 16,
      dietaryTags: ['Vegetarian'],
    },
    {
      name: 'Prosciutto di Parma & Arugula',
      description: '18-month aged prosciutto, baby wild arugula, shaved 24-month Parmigiano-Reggiano, and aged balsamic glaze.',
      price: 24.0,
      category: catMap['Wood-Fired Pizza'],
      image: IMG_PIZZA,
      ingredients: ['Prosciutto di Parma', 'Wild Arugula', 'Parmigiano-Reggiano', 'Mozzarella', 'Balsamic'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 83,
      prepTimeMinutes: 14,
      dietaryTags: [],
    },
    {
      name: 'Black Truffle Wagyu Smash Burger',
      description: 'Double seared American Wagyu patties, aged Vermont sharp cheddar, balsamic caramelized onions, black truffle aioli, and rosemary sea-salt fries.',
      price: 24.5,
      category: catMap['Artisanal Burgers'],
      image: IMG_BURGER,
      ingredients: ['American Wagyu Beef', 'Aged Sharp Cheddar', 'Caramelized Onions', 'Black Truffle Aioli', 'Toasted Brioche'],
      isFeatured: true,
      rating: 4.9,
      numReviews: 2,
      orderCount: 186,
      prepTimeMinutes: 16,
      dietaryTags: ['Chef Signature'],
    },
    {
      name: 'Smoked Brisket & Bourbon Glaze Burger',
      description: 'Prime chuck-brisket blend, applewood smoked bacon, Tillamook cheddar, crisp bread-and-butter pickles, and espresso bourbon BBQ glaze.',
      price: 22.5,
      category: catMap['Artisanal Burgers'],
      image: IMG_BURGER,
      ingredients: ['Prime Chuck & Brisket', 'Smoked Bacon', 'Tillamook Cheddar', 'House Pickles', 'Bourbon BBQ'],
      isFeatured: false,
      rating: 4.7,
      numReviews: 0,
      orderCount: 95,
      prepTimeMinutes: 17,
      dietaryTags: [],
    },
    {
      name: 'Crispy Maitake & Gruyère Burger',
      description: 'Tempura-fried wild maitake mushroom patty, melted cave-aged Gruyère, roasted garlic herb remoulade, and little gem lettuce.',
      price: 19.0,
      category: catMap['Artisanal Burgers'],
      image: IMG_BURGER,
      ingredients: ['Maitake Mushroom', 'Cave-Aged Gruyère', 'Herb Remoulade', 'Little Gem Lettuce', 'Brioche Bun'],
      isFeatured: false,
      rating: 4.6,
      numReviews: 0,
      orderCount: 62,
      prepTimeMinutes: 15,
      dietaryTags: ['Vegetarian'],
    },
    {
      name: 'Spicy Nashville Crispy Chicken Sandwich',
      description: 'Buttermilk-brined heritage chicken thigh, cayenne chili oil, fennel slaw, dill pickles, and cultured honey butter on toasted brioche.',
      price: 18.5,
      category: catMap['Artisanal Burgers'],
      image: IMG_BURGER,
      ingredients: ['Heritage Chicken Thigh', 'Cayenne Oil', 'Fennel Slaw', 'Dill Pickles', 'Brioche Bun'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 109,
      prepTimeMinutes: 14,
      dietaryTags: ['Spicy'],
    },
    {
      name: 'Short Rib Ragù Pappardelle',
      description: 'Hand-cut egg pappardelle ribbons tossed with 8-hour Barolo-braised beef short rib ragù, fresh thyme, and aged Parmigiano shavings.',
      price: 26.0,
      category: catMap['Handmade Pasta'],
      image: IMG_PASTA,
      ingredients: ['Fresh Egg Pappardelle', 'Braised Beef Short Rib', 'Barolo Wine', 'San Marzano Tomato', 'Parmigiano-Reggiano'],
      isFeatured: true,
      rating: 4.9,
      numReviews: 1,
      orderCount: 154,
      prepTimeMinutes: 18,
      dietaryTags: ['Chef Signature'],
    },
    {
      name: 'Truffle Cacio e Pepe Tonnarelli',
      description: 'Thick square-cut pasta emulsified with toasted Tellicherry black pepper, aged Pecorino Romano, and Umbrian black truffle butter.',
      price: 23.0,
      category: catMap['Handmade Pasta'],
      image: IMG_PASTA,
      ingredients: ['Tonnarelli Pasta', 'Pecorino Romano', 'Tellicherry Pepper', 'Black Truffle Butter'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 101,
      prepTimeMinutes: 14,
      dietaryTags: ['Vegetarian'],
    },
    {
      name: 'Spicy Vodka Rigatoni',
      description: 'Bronze-die rigatoni in velvety Calabrian chili tomato cream, shallots, basil oil, and crisp toasted garlic sourdough crumbs.',
      price: 21.0,
      category: catMap['Handmade Pasta'],
      image: IMG_PASTA,
      ingredients: ['Bronze-Die Rigatoni', 'Calabrian Chili', 'Tomato Cream', 'Shallots', 'Sourdough Crumbs'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 129,
      prepTimeMinutes: 14,
      dietaryTags: ['Vegetarian', 'Spicy'],
    },
    {
      name: 'Dungeness Crab & Saffron Tagliolini',
      description: 'Sweet Pacific crab, preserved Meyer lemon, saffron fumet, shallots, and wild fennel pollen over delicate egg tagliolini.',
      price: 29.5,
      category: catMap['Handmade Pasta'],
      image: IMG_PASTA,
      ingredients: ['Dungeness Crab', 'Tagliolini', 'Meyer Lemon', 'Saffron', 'Fennel Pollen'],
      isFeatured: false,
      rating: 4.9,
      numReviews: 0,
      orderCount: 68,
      prepTimeMinutes: 16,
      dietaryTags: [],
    },
    {
      name: 'Miso-Glazed Pacific Salmon Bowl',
      description: 'Caramelized white-miso Atlantic salmon, charred broccolini, Hass avocado, toasted sesame heirloom rice, and yuzu ponzu.',
      price: 25.0,
      category: catMap['Coastal Bowls'],
      image: IMG_SALMON,
      ingredients: ['Atlantic Salmon', 'White Miso', 'Charred Broccolini', 'Heirloom Rice', 'Avocado', 'Yuzu Ponzu'],
      isFeatured: true,
      rating: 4.9,
      numReviews: 1,
      orderCount: 167,
      prepTimeMinutes: 15,
      dietaryTags: ['Gluten-Free', 'High Protein'],
    },
    {
      name: 'Crispy Sesame Tofu & Forbidden Rice',
      description: 'Organic sprouted tofu glazed in ginger tamari, roasted kabocha squash, pickled radish, edamame, and black forbidden rice.',
      price: 18.5,
      category: catMap['Coastal Bowls'],
      image: IMG_SALMON,
      ingredients: ['Organic Tofu', 'Forbidden Black Rice', 'Kabocha Squash', 'Edamame', 'Ginger Tamari'],
      isFeatured: false,
      rating: 4.7,
      numReviews: 0,
      orderCount: 79,
      prepTimeMinutes: 13,
      dietaryTags: ['Vegan', 'Gluten-Free'],
    },
    {
      name: 'Hawaiian Ahi Poke & Mango Bowl',
      description: 'Sashimi-grade yellowfin tuna, champagne mango, cucumber ribbons, crispy shallots, furikake rice, and spicy sesame emulsion.',
      price: 24.0,
      category: catMap['Coastal Bowls'],
      image: IMG_SALMON,
      ingredients: ['Yellowfin Tuna', 'Champagne Mango', 'Sushi Rice', 'Cucumber', 'Spicy Sesame'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 92,
      prepTimeMinutes: 10,
      dietaryTags: ['Gluten-Free'],
    },
    {
      name: 'Harissa Roasted Chicken & Farro Bowl',
      description: 'Free-range herb chicken breast, warm spiced farro, blistered cherry tomatoes, whipped tahini yogurt, and toasted pistachios.',
      price: 21.5,
      category: catMap['Coastal Bowls'],
      image: IMG_SALMON,
      ingredients: ['Roasted Chicken', 'Organic Farro', 'Cherry Tomatoes', 'Tahini Yogurt', 'Pistachios'],
      isFeatured: false,
      rating: 4.7,
      numReviews: 0,
      orderCount: 88,
      prepTimeMinutes: 14,
      dietaryTags: ['High Protein'],
    },
    {
      name: 'Single-Origin Espresso Tiramisu',
      description: 'House-baked savoiardi soaked in dark-roast espresso and Marsala, layered with whipped mascarpone zabaglione and Valrhona cocoa.',
      price: 13.0,
      category: catMap['Patisserie & Desserts'],
      image: IMG_DESSERT,
      ingredients: ['Mascarpone', 'Single-Origin Espresso', 'Savoiardi Biscuits', 'Valrhona Cocoa', 'Marsala'],
      isFeatured: true,
      rating: 4.9,
      numReviews: 1,
      orderCount: 148,
      prepTimeMinutes: 6,
      dietaryTags: ['Vegetarian'],
    },
    {
      name: 'Burnt Basque Vanilla Cheesecake',
      description: 'Caramelized crust with a molten Madagascar vanilla bean custard center and macerated Bing cherry compote.',
      price: 14.0,
      category: catMap['Patisserie & Desserts'],
      image: IMG_DESSERT,
      ingredients: ['Cream Cheese', 'Madagascar Vanilla', 'Heavy Cream', 'Bing Cherries'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 94,
      prepTimeMinutes: 6,
      dietaryTags: ['Vegetarian', 'Gluten-Free'],
    },
    {
      name: 'Dark Chocolate Olive Oil Torte',
      description: 'Flourless 70% dark Valrhona chocolate cake infused with cold-pressed olive oil, flaky Maldon sea salt, and crème fraîche.',
      price: 13.5,
      category: catMap['Patisserie & Desserts'],
      image: IMG_DESSERT,
      ingredients: ['70% Dark Chocolate', 'Olive Oil', 'Maldon Sea Salt', 'Crème Fraîche'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 72,
      prepTimeMinutes: 6,
      dietaryTags: ['Gluten-Free'],
    },
    {
      name: 'Blood Orange & Rosemary Spritz',
      description: 'Freshly pressed Sicilian blood orange, Italian bitter botanicals, sparkling mineral water, and charred rosemary sprig.',
      price: 9.5,
      category: catMap['Botanical Bar'],
      image: IMG_BEVERAGE,
      ingredients: ['Blood Orange Juice', 'Botanical Bitters', 'Sparkling Water', 'Fresh Rosemary'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 112,
      prepTimeMinutes: 4,
      dietaryTags: ['Zero-Proof', 'Vegan'],
    },
    {
      name: 'Yuzu Ginger Fizz',
      description: 'Japanese yuzu juice, cold-pressed Peruvian ginger syrup, elderflower tonic, and dehydrated lime wheel.',
      price: 9.0,
      category: catMap['Botanical Bar'],
      image: IMG_BEVERAGE,
      ingredients: ['Yuzu Juice', 'Fresh Ginger', 'Elderflower Tonic', 'Lime'],
      isFeatured: false,
      rating: 4.7,
      numReviews: 0,
      orderCount: 84,
      prepTimeMinutes: 4,
      dietaryTags: ['Zero-Proof', 'Vegan'],
    },
    {
      name: 'Spiced Espresso Tonic',
      description: 'Double ristretto pulled over artisan cardamom tonic water with expressed Seville orange peel.',
      price: 8.5,
      category: catMap['Botanical Bar'],
      image: IMG_BEVERAGE,
      ingredients: ['Double Ristretto', 'Cardamom Tonic', 'Orange Zest'],
      isFeatured: false,
      rating: 4.8,
      numReviews: 0,
      orderCount: 77,
      prepTimeMinutes: 4,
      dietaryTags: ['Zero-Proof'],
    },
  ]);

  // 3 Active Coupons
  await Coupon.create([
    {
      code: 'WELCOME15',
      discountType: 'percentage',
      discountValue: 15,
      minimumOrder: 25,
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
      usageLimit: 500,
      usedCount: 18,
      isActive: true,
    },
    {
      code: 'CHEF10',
      discountType: 'fixed',
      discountValue: 10,
      minimumOrder: 40,
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
      usageLimit: 300,
      usedCount: 12,
      isActive: true,
    },
    {
      code: 'FEAST25',
      discountType: 'percentage',
      discountValue: 25,
      minimumOrder: 85,
      expiryDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString(),
      usageLimit: 100,
      usedCount: 4,
      isActive: true,
    },
  ]);

  // 8 Restaurant Table Slots
  await TableSlot.create([
    { tableNumber: 'T-01', capacity: 2, section: 'Window Alcove', timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'] },
    { tableNumber: 'T-02', capacity: 2, section: 'Window Alcove', timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'] },
    { tableNumber: 'T-03', capacity: 4, section: 'Main Dining Room', timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'] },
    { tableNumber: 'T-04', capacity: 4, section: 'Main Dining Room', timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'] },
    { tableNumber: 'T-05', capacity: 4, section: 'Hearth Counter', timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'] },
    { tableNumber: 'T-06', capacity: 6, section: 'Main Dining Room', timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'] },
    { tableNumber: 'T-07', capacity: 6, section: 'Patio Pergola', timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'] },
    { tableNumber: 'T-08', capacity: 10, section: 'Private Oak Room', timeSlots: ['17:30', '19:30', '21:00'] },
  ]);

  // Helper date offsets for realistic analytics & kitchen queue
  const daysAgo = (d, minsAgo = 0) =>
    new Date(Date.now() - d * 24 * 60 * 60 * 1000 - minsAgo * 60 * 1000).toISOString();

  const sampleOrdersData = [
    {
      orderNumber: 'RP-90412A',
      user: customers[0]._id,
      items: [
        { food: foods[4]._id, name: foods[4].name, price: foods[4].price, quantity: 2, image: foods[4].image },
        { food: foods[19]._id, name: foods[19].name, price: foods[19].price, quantity: 2, image: foods[19].image },
      ],
      deliveryAddress: customers[0].address,
      phone: customers[0].phone,
      notes: 'Extra truffle aioli on the side, please.',
      subtotal: 68.0,
      deliveryFee: 0,
      discount: 0,
      totalAmount: 68.0,
      paymentMethod: 'stripe',
      paymentStatus: 'paid',
      orderStatus: 'Pending',
      priority: true,
      createdAt: daysAgo(0, 6),
    },
    {
      orderNumber: 'RP-90411B',
      user: customers[1]._id,
      items: [
        { food: foods[0]._id, name: foods[0].name, price: foods[0].price, quantity: 1, image: foods[0].image },
        { food: foods[8]._id, name: foods[8].name, price: foods[8].price, quantity: 1, image: foods[8].image },
        { food: foods[16]._id, name: foods[16].name, price: foods[16].price, quantity: 1, image: foods[16].image },
      ],
      deliveryAddress: customers[1].address,
      phone: customers[1].phone,
      notes: 'Ring bell #2 on arrival.',
      subtotal: 58.5,
      deliveryFee: 0,
      discount: 8.78,
      couponCode: 'WELCOME15',
      totalAmount: 49.72,
      paymentMethod: 'stripe',
      paymentStatus: 'paid',
      orderStatus: 'Confirmed',
      priority: false,
      createdAt: daysAgo(0, 14),
    },
    {
      orderNumber: 'RP-90410C',
      user: customers[2]._id,
      items: [
        { food: foods[12]._id, name: foods[12].name, price: foods[12].price, quantity: 2, image: foods[12].image },
        { food: foods[20]._id, name: foods[20].name, price: foods[20].price, quantity: 1, image: foods[20].image },
      ],
      deliveryAddress: customers[2].address,
      phone: customers[2].phone,
      notes: 'Dressing on the side.',
      subtotal: 59.0,
      deliveryFee: 0,
      discount: 0,
      totalAmount: 59.0,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'Preparing',
      priority: false,
      createdAt: daysAgo(0, 22),
    },
    {
      orderNumber: 'RP-90409D',
      user: customers[3]._id,
      items: [
        { food: foods[1]._id, name: foods[1].name, price: foods[1].price, quantity: 1, image: foods[1].image },
        { food: foods[10]._id, name: foods[10].name, price: foods[10].price, quantity: 1, image: foods[10].image },
      ],
      deliveryAddress: customers[3].address,
      phone: customers[3].phone,
      notes: '',
      subtotal: 43.0,
      deliveryFee: 4.99,
      discount: 0,
      totalAmount: 47.99,
      paymentMethod: 'stripe',
      paymentStatus: 'paid',
      orderStatus: 'Ready',
      priority: false,
      createdAt: daysAgo(0, 34),
    },
    {
      orderNumber: 'RP-90398E',
      user: customers[4]._id,
      items: [
        { food: foods[8]._id, name: foods[8].name, price: foods[8].price, quantity: 2, image: foods[8].image },
        { food: foods[16]._id, name: foods[16].name, price: foods[16].price, quantity: 2, image: foods[16].image },
      ],
      deliveryAddress: customers[4].address,
      phone: customers[4].phone,
      notes: '',
      subtotal: 78.0,
      deliveryFee: 0,
      discount: 10.0,
      couponCode: 'CHEF10',
      totalAmount: 68.0,
      paymentMethod: 'stripe',
      paymentStatus: 'paid',
      orderStatus: 'Delivered',
      createdAt: daysAgo(1, 120),
    },
    {
      orderNumber: 'RP-90377F',
      user: customers[0]._id,
      items: [
        { food: foods[0]._id, name: foods[0].name, price: foods[0].price, quantity: 2, image: foods[0].image },
        { food: foods[4]._id, name: foods[4].name, price: foods[4].price, quantity: 1, image: foods[4].image },
      ],
      deliveryAddress: customers[0].address,
      phone: customers[0].phone,
      notes: '',
      subtotal: 63.5,
      deliveryFee: 0,
      discount: 0,
      totalAmount: 63.5,
      paymentMethod: 'stripe',
      paymentStatus: 'paid',
      orderStatus: 'Delivered',
      createdAt: daysAgo(2, 90),
    },
    {
      orderNumber: 'RP-90354G',
      user: customers[1]._id,
      items: [
        { food: foods[11]._id, name: foods[11].name, price: foods[11].price, quantity: 2, image: foods[11].image },
        { food: foods[19]._id, name: foods[19].name, price: foods[19].price, quantity: 2, image: foods[19].image },
      ],
      deliveryAddress: customers[1].address,
      phone: customers[1].phone,
      notes: '',
      subtotal: 78.0,
      deliveryFee: 0,
      discount: 0,
      totalAmount: 78.0,
      paymentMethod: 'cod',
      paymentStatus: 'paid',
      orderStatus: 'Delivered',
      createdAt: daysAgo(3, 45),
    },
    {
      orderNumber: 'RP-90321H',
      user: customers[2]._id,
      items: [
        { food: foods[12]._id, name: foods[12].name, price: foods[12].price, quantity: 1, image: foods[12].image },
        { food: foods[17]._id, name: foods[17].name, price: foods[17].price, quantity: 1, image: foods[17].image },
      ],
      deliveryAddress: customers[2].address,
      phone: customers[2].phone,
      notes: '',
      subtotal: 39.0,
      deliveryFee: 4.99,
      discount: 0,
      totalAmount: 43.99,
      paymentMethod: 'stripe',
      paymentStatus: 'paid',
      orderStatus: 'Delivered',
      createdAt: daysAgo(5, 60),
    },
  ];

  const createdOrders = await Order.create(sampleOrdersData);

  await Payment.create(
    createdOrders.map((o, idx) => ({
      user: o.user,
      order: o._id,
      amount: o.totalAmount,
      currency: 'usd',
      transactionId: o.paymentMethod === 'stripe' ? `pi_seed_904${idx}` : `COD_SEED_${idx}`,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
    }))
  );

  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrowStr = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  await Reservation.create([
    {
      reservationCode: 'RES-401A',
      user: customers[0]._id,
      customerName: customers[0].name,
      email: customers[0].email,
      phone: customers[0].phone,
      date: todayStr,
      time: '19:30',
      numberOfGuests: 4,
      tableNumber: 'T-03',
      specialRequests: 'Anniversary dinner, window or hearth view if available.',
      status: 'Confirmed',
    },
    {
      reservationCode: 'RES-402B',
      user: customers[1]._id,
      customerName: customers[1].name,
      email: customers[1].email,
      phone: customers[1].phone,
      date: todayStr,
      time: '20:30',
      numberOfGuests: 2,
      tableNumber: 'T-01',
      specialRequests: 'One vegetarian tasting preference.',
      status: 'Pending',
    },
    {
      reservationCode: 'RES-403C',
      user: customers[3]._id,
      customerName: customers[3].name,
      email: customers[3].email,
      phone: customers[3].phone,
      date: tomorrowStr,
      time: '18:30',
      numberOfGuests: 6,
      tableNumber: 'T-06',
      specialRequests: 'Team celebration dinner.',
      status: 'Pending',
    },
    {
      reservationCode: 'RES-404D',
      user: customers[4]._id,
      customerName: customers[4].name,
      email: customers[4].email,
      phone: customers[4].phone,
      date: todayStr,
      time: '17:30',
      numberOfGuests: 2,
      tableNumber: 'T-02',
      specialRequests: '',
      status: 'Seated',
    },
  ]);

  await Review.create([
    {
      user: customers[0]._id,
      food: foods[4]._id,
      order: createdOrders[5]._id,
      rating: 5,
      comment: 'The sear on the Wagyu patties and the earthy truffle aioli make this one of the finest burgers in the city.',
      isApproved: true,
    },
    {
      user: customers[1]._id,
      food: foods[0]._id,
      order: createdOrders[1]._id,
      rating: 5,
      comment: 'Blistered crust with crisp chew and bright San Marzano sauce. Arrived piping hot.',
      isApproved: true,
    },
    {
      user: customers[2]._id,
      food: foods[12]._id,
      order: createdOrders[7]._id,
      rating: 5,
      comment: 'Perfectly caramelized miso glaze on the salmon and the yuzu ponzu ties everything together.',
      isApproved: true,
    },
    {
      user: customers[4]._id,
      food: foods[8]._id,
      order: createdOrders[4]._id,
      rating: 5,
      comment: 'Silky fresh pappardelle and deeply savory short rib ragù. Generous portion as well.',
      isApproved: true,
    },
    {
      user: customers[3]._id,
      food: foods[16]._id,
      rating: 5,
      comment: 'Balanced espresso bitterness with light mascarpone cream—never overly sweet.',
      isApproved: true,
    },
  ]);

  console.log(`[Seed] Database initialized by ${admin.name} with 8 users, 6 categories, 22 dishes, 8 orders, and 4 reservations.`);
  return { seeded: true };
}

// Allow running standalone via `npm run seed`
const isDirectExecution = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectExecution) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ force: true });
      process.exit(0);
    } catch (err) {
      console.error('[Seed Error]', err);
      process.exit(1);
    }
  })();
}
