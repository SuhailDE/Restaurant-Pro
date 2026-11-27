import Category from '../models/Category.js';
import Food from '../models/Food.js';
import Order from '../models/Order.js';
import Reservation from '../models/Reservation.js';
import User from '../models/User.js';

export async function getDashboardStats(req, res, next) {
  try {
    const [orders, customersCount, foodsCount, reservationsCount] = await Promise.all([
      Order.find({}).populate('user', 'name email').sort({ createdAt: -1 }),
      User.countDocuments({ role: 'customer' }),
      Food.countDocuments({}),
      Reservation.countDocuments({}),
    ]);

    const activeOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = Number(
      activeOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0).toFixed(2)
    );
    const pendingOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Out for Delivery'].includes(o.orderStatus)
    ).length;
    const completedOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;

    return res.status(200).json({
      success: true,
      stats: {
        totalRevenue,
        totalOrders: orders.length,
        totalCustomers: customersCount,
        totalFoodItems: foodsCount,
        pendingOrders,
        completedOrders,
        totalReservations: reservationsCount,
      },
      recentOrders: orders.slice(0, 8),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getSalesAnalytics(req, res, next) {
  try {
    const { period = 'daily' } = req.query;
    const [orders, foods, categories] = await Promise.all([
      Order.find({}),
      Food.find({}),
      Category.find({}),
    ]);

    const validOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');

    // Group revenue & orders by period
    const buckets = new Map();
    for (const order of validOrders) {
      const date = new Date(order.createdAt || Date.now());
      let label = date.toISOString().slice(0, 10);

      if (period === 'weekly') {
        const startOfWeek = new Date(date);
        const day = startOfWeek.getUTCDay();
        startOfWeek.setUTCDate(startOfWeek.getUTCDate() - day);
        label = `Wk ${startOfWeek.toISOString().slice(5, 10)}`;
      } else if (period === 'monthly') {
        label = date.toISOString().slice(0, 7);
      } else {
        label = date.toISOString().slice(5, 10);
      }

      const curr = buckets.get(label) || { label, revenue: 0, orders: 0 };
      curr.revenue = Number((curr.revenue + (Number(order.totalAmount) || 0)).toFixed(2));
      curr.orders += 1;
      buckets.set(label, curr);
    }

    const salesSeries = Array.from(buckets.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    );

    // Best-selling categories
    const foodCatMap = new Map();
    const catNameMap = new Map();
    for (const c of categories) {
      catNameMap.set(String(c._id), c.name);
    }
    for (const f of foods) {
      const cid = String(typeof f.category === 'object' ? f.category?._id : f.category);
      foodCatMap.set(String(f._id), catNameMap.get(cid) || 'Other');
    }

    const categorySales = new Map();
    for (const order of validOrders) {
      for (const item of order.items || []) {
        const fid = String(typeof item.food === 'object' ? item.food?._id : item.food);
        const catName = foodCatMap.get(fid) || 'House Specials';
        const curr = categorySales.get(catName) || { name: catName, revenue: 0, units: 0 };
        curr.revenue = Number(
          (curr.revenue + Number(item.price) * Number(item.quantity)).toFixed(2)
        );
        curr.units += Number(item.quantity);
        categorySales.set(catName, curr);
      }
    }

    const bestSellingCategories = Array.from(categorySales.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    return res.status(200).json({
      success: true,
      period,
      salesSeries,
      bestSellingCategories,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPopularFoods(req, res, next) {
  try {
    const foods = await Food.find({})
      .populate('category', 'name')
      .sort({ orderCount: -1, rating: -1 })
      .limit(10);

    const enriched = foods.map((f) => ({
      ...f,
      estimatedRevenue: Number(((Number(f.orderCount) || 0) * Number(f.price)).toFixed(2)),
    }));

    return res.status(200).json({
      success: true,
      popularFoods: enriched,
    });
  } catch (err) {
    return next(err);
  }
}
