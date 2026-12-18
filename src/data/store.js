const STORAGE_KEY = 'compylo_gym_react_v3';
const SESSION_KEY = 'compylo_admin_session_v2';

export function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function addMonthsISO(dateStr, months) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export async function sha256Hex(text) {
  const buf = new TextEncoder().encode(String(text));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const DEFAULT_DATA = {
  auth: {
    username: '',
    passHash: '',
    pinHash: ''
  },
  settings: {
    gymName: 'COMPYLO GYM',
    tagline: 'BUILT IN IRON. ENGINEERED FOR RESULTS.',
    whatsappNumber: '919876543210',
    phoneDisplay: '+91 98765 43210',
    email: 'hello@compylogym.com',
    address: 'Plot 42, Fitness Avenue, Sector 18, Gurugram, Haryana 122015',
    timings: 'Mon–Sat: 5:30 AM – 10:30 PM | Sun: 7:00 AM – 2:00 PM',
    owner: {
      name: 'Vikramaditya Singh',
      title: 'Founder & Head Performance Coach',
      experience: '12+ Years Coaching • CSCS & Sports Nutritionist',
      bio: 'Founded Compylo Gym to replace guesswork with biomechanics-grade equipment, measurable strength progression, and science-backed weekly nutrition.',
      quote: 'Discipline outlasts motivation. Track every rep, fuel with precision, and own your transformation.',
      image: '/images/owner-coach.jpg'
    },
    socials: {
      instagram: 'https://instagram.com/compylogym',
      youtube: 'https://youtube.com/@compylogym',
      facebook: 'https://facebook.com/compylogym',
      twitter: 'https://x.com/compylogym'
    }
  },
  pricingPlans: [
    {
      id: 'monthly',
      name: 'Starter Monthly',
      price: 1499,
      durationLabel: 'per month',
      months: 1,
      popular: false,
      badge: 'Flexible',
      features: [
        'Full Strength Floor & Cardio Zone',
        'Locker & Hot Shower Access',
        'Free Weekly Diet Plan Access',
        'Machine Form Orientation'
      ]
    },
    {
      id: 'quarterly',
      name: 'Pro Transformation',
      price: 3999,
      durationLabel: 'per 3 months',
      months: 3,
      popular: true,
      badge: 'Most Popular',
      features: [
        'All Starter Monthly Benefits',
        'Bi-Weekly InBody Composition Scan',
        'Custom Macro & Diet Adjustments',
        '2 Group HIIT / Mobility Classes Weekly',
        'Priority WhatsApp Coach Support'
      ]
    },
    {
      id: 'annual',
      name: 'Elite Annual',
      price: 11999,
      durationLabel: 'per year',
      months: 12,
      popular: false,
      badge: 'Best Value',
      features: [
        'Unlimited 365-Day Club Access',
        'Monthly 1-on-1 Coach Check-in',
        '4 Guest Passes per Quarter',
        'Steam & Recovery Lounge Access',
        'Compylo Pro Welcome Kit'
      ]
    },
    {
      id: 'pt',
      name: '1-on-1 Personal Coaching',
      price: 6499,
      durationLabel: 'per month',
      months: 1,
      popular: false,
      badge: '100% Guided',
      features: [
        'Dedicated Certified Personal Coach',
        '24 Assisted Training Sessions / Mo',
        'Daily Nutrition & Supplement Tracking',
        'Video Form Analysis & Rehab Support'
      ]
    }
  ],
  machines: [
    {
      id: 'bench-press',
      name: 'Olympic Flat Bench Press',
      category: 'Chest',
      image: '/images/machine-strength.jpg',
      muscles: 'Pectoralis Major, Anterior Deltoids, Triceps',
      difficulty: 'Beginner – Advanced',
      setsReps: '4 Sets × 8–10 Reps',
      howToUse: [
        'Lie flat with eyes directly under the barbell and feet planted firmly on the floor.',
        'Grip the bar slightly wider than shoulder-width and retract your shoulder blades into the pad.',
        'Unrack with straight arms and lower under control to mid-chest.',
        'Drive feet into the floor and press explosively without bouncing off the chest.'
      ],
      proTip: 'Keep wrists stacked directly over elbows and maintain a slight natural lower-back arch.'
    },
    {
      id: 'cable-crossover',
      name: 'Dual Cable Crossover Trainer',
      category: 'Chest',
      image: '/images/machine-strength.jpg',
      muscles: 'Inner & Lower Chest, Shoulders, Core',
      difficulty: 'All Levels',
      setsReps: '3 Sets × 12–15 Reps',
      howToUse: [
        'Set both pulleys to shoulder height for mid-chest or high for lower-chest emphasis.',
        'Step forward into a staggered stance for stability with a slight torso lean.',
        'Bring handles together in a wide hugging arc until hands meet in front of your chest.',
        'Pause for a 1-second peak squeeze, then return slowly under control.'
      ],
      proTip: 'Keep constant tension—never let the weight stack slam between reps.'
    },
    {
      id: 'power-rack',
      name: 'Competition Squat Power Rack',
      category: 'Back',
      image: '/images/hero-gym.jpg',
      muscles: 'Full Body: Quads, Glutes, Erector Spinae, Core',
      difficulty: 'Intermediate – Advanced',
      setsReps: '5 Sets × 5–8 Reps',
      howToUse: [
        'Set J-hooks at mid-chest height and safety spotter arms just below squat depth.',
        'Brace your core, unrack cleanly, and take two controlled steps back.',
        'Break at hips and knees together until hip crease is parallel or below.',
        'Drive up evenly through the whole foot.'
      ],
      proTip: 'Always use barbell collars and set safety pins before heavy sets.'
    },
    {
      id: 'lat-pulldown',
      name: 'Wide-Grip Lat Pulldown',
      category: 'Back',
      image: '/images/machine-strength.jpg',
      muscles: 'Latissimus Dorsi, Rhomboids, Biceps, Rear Delts',
      difficulty: 'Beginner',
      setsReps: '3 Sets × 10–12 Reps',
      howToUse: [
        'Adjust the thigh pad snugly so your legs stay locked during heavy pulls.',
        'Take an overhand grip slightly wider than shoulder-width and lean back ~15°.',
        'Pull the bar toward your upper collarbone by driving elbows down and back.',
        'Control the bar back to a full overhead lat stretch.'
      ],
      proTip: 'Initiate every rep by depressing your shoulder blades, not pulling with your wrists.'
    },
    {
      id: 'leg-press',
      name: '45° Plate-Loaded Leg Press',
      category: 'Legs',
      image: '/images/machine-legs-cardio.jpg',
      muscles: 'Quadriceps, Glutes, Hamstrings',
      difficulty: 'Beginner – Intermediate',
      setsReps: '4 Sets × 10–12 Reps',
      howToUse: [
        'Sit with lower back and glutes pressed flat against the backrest.',
        'Place feet shoulder-width apart in the middle of the sled.',
        'Disengage safety catches and lower until knees reach ~90°.',
        'Push through heels and midfoot without snapping knees into lockout.'
      ],
      proTip: 'Stop lowering just before your lower back lifts off the pad.'
    },
    {
      id: 'treadmill-pro',
      name: 'Curve & Pro Sprint Treadmill',
      category: 'Cardio',
      image: '/images/machine-legs-cardio.jpg',
      muscles: 'Cardiovascular System, Calves, Hamstrings, Glutes',
      difficulty: 'All Levels',
      setsReps: '20–30 Mins HIIT or Incline Walk',
      howToUse: [
        'Start with a 3-minute brisk walk to warm up ankles and hips.',
        'For fat loss, run 30s sprint / 60s walk intervals or 12% incline walk.',
        'Keep posture tall and swing arms naturally.',
        'Cool down for 3 minutes before stepping off.'
      ],
      proTip: 'Avoid holding onto the front rails on incline walks to burn ~20% more calories.'
    }
  ],
  dietPlans: {
    fat_loss: {
      title: 'Lean Cut & Fat Loss Plan',
      subtitle: 'High-protein, calorie-deficit 7-day protocol to preserve muscle while dropping body fat.',
      proteinPerKg: 1.8,
      fatsPercent: 25,
      kcalPerKg: 28,
      goalCalorieOffset: -350,
      youngAgeFactor: 1.05,
      seniorAgeFactor: 0.92,
      days: [
        { day: 'Monday', breakfast: '3 Egg Whites + 1 Whole Egg Omelette, 1 Multigrain Toast, Black Coffee', midMorning: '1 Apple + 10 Soaked Almonds', lunch: '150g Grilled Chicken / Paneer, 1 Bowl Brown Rice, Salad', preWorkout: '1 Banana + Black Coffee', dinner: '150g Grilled Fish / Tofu, Stir-Fried Broccoli & Peppers' },
        { day: 'Tuesday', breakfast: '50g Oats in Skim Milk/Water + 1 Scoop Whey + Chia Seeds', midMorning: '1 Guava + 5 Walnuts', lunch: '2 Multigrain Rotis, 1 Bowl Dal Tadka, 100g Curd + Salad', preWorkout: '1 Boiled Sweet Potato + Green Tea', dinner: 'Paneer Bhurji (120g) + Sautéed Spinach & Zucchini' },
        { day: 'Wednesday', breakfast: '2 Moong Dal Chillas + Mint Chutney + 150g Low-Fat Curd', midMorning: '1 Orange + 1 Tbsp Pumpkin Seeds', lunch: '150g Herb Chicken / Soya Chunks, 120g Quinoa, Salad', preWorkout: '1 Apple + 5 Almonds', dinner: 'Clear Chicken / Veg Soup + 120g Grilled Paneer Tikka' },
        { day: 'Thursday', breakfast: '3 Boiled Eggs + 1 Bowl Papaya + Green Tea', midMorning: 'Buttermilk (Chaas) + 8 Almonds', lunch: '150g Fish/Chicken/Rajma, 1 Bowl Steamed Rice, Salad', preWorkout: '1 Banana + Black Coffee', dinner: '2 Besan Chillas + Grilled Veggies + 100g Greek Yogurt' },
        { day: 'Friday', breakfast: 'Protein Smoothie (1 Scoop Whey, Spinach, Berries, Almond Milk)', midMorning: '1 Bowl Watermelon + 10 Peanuts', lunch: '2 Jowar Rotis, Palak Paneer (120g), Sprouts Salad', preWorkout: '1 Brown Bread + 1 Tsp Peanut Butter', dinner: '150g Tandoori Chicken / Soya Tikka + Mint Salad' },
        { day: 'Saturday', breakfast: 'Vegetable Poha + 2 Boiled Egg Whites / 80g Paneer', midMorning: 'Coconut Water + 6 Walnuts', lunch: '150g Grilled Chicken / Chana Masala, Brown Rice, Raita', preWorkout: '1 Banana + Green Tea', dinner: '150g Grilled Fish / Tofu + Roasted Mushrooms' },
        { day: 'Sunday', breakfast: '2 Egg Omelette with Veggies + 1 Multigrain Toast', midMorning: '1 Seasonal Fruit + Green Tea', lunch: 'Controlled Home-Cooked Meal (high protein focus)', preWorkout: 'Light Walk / Mobility Day', dinner: 'Moong Dal Khichdi (1 bowl) + Cucumber Raita' }
      ]
    },
    muscle_gain: {
      title: 'Clean Hypertrophy & Muscle Gain',
      subtitle: 'Calorie-surplus, carb-timed nutrition to fuel heavy progressive overload and recovery.',
      proteinPerKg: 2.0,
      fatsPercent: 22,
      kcalPerKg: 28,
      goalCalorieOffset: 350,
      youngAgeFactor: 1.05,
      seniorAgeFactor: 0.92,
      days: [
        { day: 'Monday', breakfast: '4 Whole Eggs (or 150g Paneer) + 2 Peanut Butter Toasts + 1 Banana', midMorning: 'Banana Whey Shake + 15 Almonds', lunch: '200g Chicken Breast / Soya, 200g Rice, Dal & Salad', preWorkout: '2 Bananas + 1 Tbsp Honey + Black Coffee', dinner: '200g Fish / Paneer + 2 Rotis + Mixed Veggies' },
        { day: 'Tuesday', breakfast: '80g Masala Oats + 1 Scoop Whey + 1 Tbsp Peanut Butter', midMorning: '150g Curd + Raisins & Cashews', lunch: '3 Rotis, Rajma/Chole, 150g Grilled Chicken/Tofu, Salad', preWorkout: '150g Sweet Potato + 1 Apple', dinner: '200g Egg Curry or Paneer Masala + 180g Jeera Rice' },
        { day: 'Wednesday', breakfast: '3 Besan-Paneer Chillas + 1 Glass Milk + 4 Dates', midMorning: '2 Boiled Eggs + 1 Orange', lunch: '200g Chicken Biryani (low oil) or Soya Pulao + Raita', preWorkout: '2 Toasts with Peanut Butter', dinner: '200g Grilled Chicken / Paneer + 2 Rotis + Broccoli' },
        { day: 'Thursday', breakfast: '4 Egg Scramble + 2 Multigrain Breads', midMorning: 'Oats-Banana-Whey Smoothie', lunch: '200g Fish/Chicken, 200g Steamed Rice, Salad', preWorkout: '1 Banana + 30g Oats', dinner: '180g Paneer Bhurji + 3 Rotis + Salad' },
        { day: 'Friday', breakfast: '2 Stuffed Paneer Parathas + 200g Curd', midMorning: '1 Apple + 20g Roasted Chana & Peanuts', lunch: '200g Chicken/Soya Curry, 200g Brown Rice, Veggies', preWorkout: '2 Bananas + Black Coffee', dinner: '200g Grilled Chicken/Tofu + Mashed Potatoes' },
        { day: 'Saturday', breakfast: '80g Muesli with Milk + 1 Scoop Whey + 10 Almonds', midMorning: 'Sprouts Chaat (100g) + Lemon', lunch: '3 Rotis, 200g Kadhai Chicken/Paneer, Dal & Salad', preWorkout: '1 Sweet Potato + 4 Dates', dinner: '4 Egg Whites + 2 Whole Eggs + 150g Rice' },
        { day: 'Sunday', breakfast: '3-Egg Omelette / Paneer Sandwich + Fresh Juice', midMorning: 'Mixed Nuts + 1 Fruit', lunch: 'Family Sunday Meal (Chicken/Paneer + Rice/Roti)', preWorkout: 'Active Recovery / Mobility', dinner: '150g Grilled Chicken/Tofu + 2 Rotis + Turmeric Milk' }
      ]
    },
    maintenance: {
      title: 'Athletic Maintenance & Energy',
      subtitle: 'Balanced macros for steady energy, gym performance, and year-round lean physique.',
      proteinPerKg: 1.6,
      fatsPercent: 25,
      kcalPerKg: 28,
      goalCalorieOffset: 0,
      youngAgeFactor: 1.05,
      seniorAgeFactor: 0.92,
      days: [
        { day: 'Monday', breakfast: '2 Whole Eggs + 2 Egg Whites + 2 Toasts + Coffee', midMorning: '1 Seasonal Fruit + 10 Almonds', lunch: '150g Chicken/Paneer, 150g Rice, Dal & Salad', preWorkout: '1 Banana + Green Tea', dinner: '2 Rotis + 150g Grilled Fish/Tofu + Sabzi' },
        { day: 'Tuesday', breakfast: '60g Oats with Milk, Seeds & 1 Scoop Whey', midMorning: 'Buttermilk + 5 Walnuts', lunch: '2 Rotis + Rajma/Chole + 100g Curd + Salad', preWorkout: '1 Apple + 1 Tsp Peanut Butter', dinner: '150g Paneer Tikka + Sautéed Veggies + 1 Roti' },
        { day: 'Wednesday', breakfast: '2 Moong Dal Chillas + 100g Paneer Stuffing', midMorning: '1 Guava + 10 Peanuts', lunch: '150g Grilled Chicken/Soya, 150g Rice, Salad', preWorkout: '1 Banana + Black Coffee', dinner: 'Veggie & Chicken/Tofu Stir-Fry + Soup' },
        { day: 'Thursday', breakfast: 'Poha with Peanuts + 2 Boiled Eggs / Curd', midMorning: 'Coconut Water + 8 Almonds', lunch: '2 Rotis + Dal + 150g Chicken/Paneer Sabzi', preWorkout: '1 Boiled Sweet Potato', dinner: '150g Grilled Fish/Paneer + Mixed Greens' },
        { day: 'Friday', breakfast: 'Protein Smoothie (Whey, Banana, Oats, Milk)', midMorning: '1 Orange + Roasted Makhana', lunch: '150g Chicken/Chana Pulao + Raita', preWorkout: '1 Toast + Peanut Butter', dinner: '2 Rotis + Egg/Paneer Bhurji + Salad' },
        { day: 'Saturday', breakfast: '2 Besan Chillas + Mint Chutney + Milk', midMorning: '1 Bowl Papaya + Pumpkin Seeds', lunch: '2 Rotis + Palak Paneer / Chicken Curry + Salad', preWorkout: '1 Banana + Green Tea', dinner: '150g Tandoori Chicken/Tofu + Grilled Veggies' },
        { day: 'Sunday', breakfast: '2-Egg Omelette or Idli-Sambar + Filter Coffee', midMorning: 'Mixed Dry Fruits (20g)', lunch: 'Balanced Home Thali (Dal, Sabzi, Roti, Rice, Curd)', preWorkout: 'Rest & Recovery', dinner: 'Light Khichdi + Curd + Salad' }
      ]
    }
  },
  members: [
    { id: 'm-101', name: 'Aarav Sharma', phone: '9876501122', age: 26, weight: 74, planId: 'quarterly', planName: 'Pro Transformation', totalFee: 3999, feePaid: 3999, joinDate: todayISO(-45), expiryDate: addMonthsISO(todayISO(-45), 3), status: 'Active' },
    { id: 'm-102', name: 'Priya Nair', phone: '9876502233', age: 29, weight: 61, planId: 'annual', planName: 'Elite Annual', totalFee: 11999, feePaid: 13500, joinDate: todayISO(-90), expiryDate: addMonthsISO(todayISO(-90), 12), status: 'Active' },
    { id: 'm-103', name: 'Rohan Malhotra', phone: '9876503344', age: 32, weight: 86, planId: 'pt', planName: '1-on-1 Personal Coaching', totalFee: 6499, feePaid: 4000, joinDate: todayISO(-12), expiryDate: addMonthsISO(todayISO(-12), 1), status: 'Active' },
    { id: 'm-104', name: 'Sneha Verma', phone: '9876504455', age: 24, weight: 57, planId: 'monthly', planName: 'Starter Monthly', totalFee: 1499, feePaid: 1499, joinDate: todayISO(-25), expiryDate: addMonthsISO(todayISO(-25), 1), status: 'Expiring' },
    { id: 'm-105', name: 'Kabir Mehta', phone: '9876505566', age: 28, weight: 79, planId: 'quarterly', planName: 'Pro Transformation', totalFee: 3999, feePaid: 2500, joinDate: todayISO(-30), expiryDate: addMonthsISO(todayISO(-30), 3), status: 'Active' },
    { id: 'm-106', name: 'Ananya Gupta', phone: '9876506677', age: 35, weight: 65, planId: 'annual', planName: 'Elite Annual', totalFee: 11999, feePaid: 11999, joinDate: todayISO(-120), expiryDate: addMonthsISO(todayISO(-120), 12), status: 'Active' },
    { id: 'm-107', name: 'Devraj Patel', phone: '9876507788', age: 22, weight: 69, planId: 'monthly', planName: 'Starter Monthly', totalFee: 1499, feePaid: 1000, joinDate: todayISO(-34), expiryDate: addMonthsISO(todayISO(-34), 1), status: 'Expired' },
    { id: 'm-108', name: 'Meera Kapoor', phone: '9876508899', age: 31, weight: 63, planId: 'quarterly', planName: 'Pro Transformation', totalFee: 3999, feePaid: 5000, joinDate: todayISO(-18), expiryDate: addMonthsISO(todayISO(-18), 3), status: 'Active' }
  ],
  attendance: (() => {
    const map = {};
    const ids = ['m-101', 'm-102', 'm-103', 'm-104', 'm-105', 'm-106', 'm-107', 'm-108'];
    for (let d = -4; d <= 0; d++) {
      const key = todayISO(d);
      map[key] = {};
      ids.forEach((id, idx) => {
        if (d === 0 && idx > 5) return;
        map[key][id] = (idx + Math.abs(d)) % 4 === 0 ? 'absent' : 'present';
      });
    }
    return map;
  })(),
  earnings: [
    { id: 'e-1', date: todayISO(-2), memberId: 'm-103', memberName: 'Rohan Malhotra', planName: '1-on-1 Personal Coaching', amount: 4000, type: 'Plan Fee', method: 'UPI', note: '₹2,499 balance pending' },
    { id: 'e-2', date: todayISO(-5), memberId: 'm-108', memberName: 'Meera Kapoor', planName: 'Pro Transformation', amount: 1001, type: 'Advance', method: 'UPI', note: 'Advance for next renewal' },
    { id: 'e-3', date: todayISO(-10), memberId: 'm-101', memberName: 'Aarav Sharma', planName: 'Pro Transformation', amount: 3999, type: 'Plan Fee', method: 'UPI', note: 'Full payment' },
    { id: 'e-4', date: todayISO(-14), memberId: 'm-104', memberName: 'Sneha Verma', planName: 'Starter Monthly', amount: 1499, type: 'Plan Fee', method: 'Cash', note: 'Full payment' },
    { id: 'e-5', date: todayISO(-18), memberId: 'm-108', memberName: 'Meera Kapoor', planName: 'Pro Transformation', amount: 3999, type: 'Plan Fee', method: 'Card', note: 'Initial plan fee' },
    { id: 'e-6', date: todayISO(-20), memberId: 'm-102', memberName: 'Priya Nair', planName: 'Elite Annual', amount: 1501, type: 'Advance', method: 'UPI', note: 'Advance credit' },
    { id: 'e-7', date: todayISO(-28), memberId: 'm-105', memberName: 'Kabir Mehta', planName: 'Pro Transformation', amount: 2500, type: 'Plan Fee', method: 'Card', note: '₹1,499 balance due' },
    { id: 'e-8', date: todayISO(-45), memberId: 'm-106', memberName: 'Ananya Gupta', planName: 'Elite Annual', amount: 11999, type: 'Plan Fee', method: 'Bank Transfer', note: 'Full payment' },
    { id: 'e-9', date: todayISO(-90), memberId: 'm-102', memberName: 'Priya Nair', planName: 'Elite Annual', amount: 11999, type: 'Plan Fee', method: 'UPI', note: 'Annual fee' }
  ],
  bookings: [
    { id: 'b-1', name: 'Siddharth Rao', phone: '9811223344', date: todayISO(1), slot: 'Morning (6:00 AM – 9:00 AM)', goal: 'Muscle Gain', status: 'Confirmed', createdAt: todayISO(-1) },
    { id: 'b-2', name: 'Neha Joshi', phone: '9822334455', date: todayISO(2), slot: 'Evening (5:00 PM – 8:00 PM)', goal: 'Fat Loss', status: 'Pending', createdAt: todayISO(0) },
    { id: 'b-3', name: 'Arjun Deshmukh', phone: '9833445566', date: todayISO(0), slot: 'Afternoon (12:00 PM – 4:00 PM)', goal: 'General Fitness', status: 'Visited', createdAt: todayISO(-2) }
  ],
  faqs: [
    { q: 'Do I get a free trial visit before joining Compylo Gym?', a: 'Yes! Book a 100% free guided tour and trial workout using our Visit Booking section or directly via WhatsApp.' },
    { q: 'Is the Weekly Diet Plan really free?', a: 'Completely free! Enter your age, weight, and goal in our Get Diet Engine to generate a personalized 7-day plan managed by our coaches.' },
    { q: 'Do trainers help beginners use the gym machines safely?', a: 'Every membership includes machine orientation, and our interactive Machines Guide gives step-by-step form cues for every station.' },
    { q: 'Can I freeze or upgrade my membership plan later?', a: 'Yes, Quarterly and Annual plans support travel/medical freeze periods, and upgrades only cost the plan difference.' },
    { q: 'What are the gym timings and parking facilities?', a: 'Open Monday–Saturday 5:30 AM to 10:30 PM, and Sunday 7:00 AM to 2:00 PM with dedicated 2-wheeler & 4-wheeler parking.' },
    { q: 'How can I contact the gym owner directly?', a: 'Use any WhatsApp button on the site to connect directly with our founder and coaching desk.' }
  ],
  gallery: [
    { id: 'g-1', title: 'Main Iron & Power Rack Arena', tag: 'Training Floor', image: '/images/hero-gym.jpg', span: 'wide' },
    { id: 'g-2', title: 'Heavy Deadlift PR Night', tag: 'Best Moments', image: '/images/gallery-deadlift.jpg', span: 'normal' },
    { id: 'g-3', title: 'Battle Ropes & Conditioning Turf', tag: 'HIIT Zone', image: '/images/gallery-turf.jpg', span: 'normal' },
    { id: 'g-4', title: 'Olympic Bench & Cable Station', tag: 'Strength', image: '/images/machine-strength.jpg', span: 'normal' },
    { id: 'g-5', title: '45° Leg Press & Sprint Track', tag: 'Lower Body', image: '/images/machine-legs-cardio.jpg', span: 'normal' },
    { id: 'g-6', title: '1-on-1 Performance Coaching', tag: 'Coaching', image: '/images/owner-coach.jpg', span: 'normal' }
  ],
  reviews: [
    { id: 'r-1', name: 'Aarav Sharma', badge: 'Lost 11 kg in 14 Weeks', rating: 5, text: 'The free weekly diet engine + Coach Vikram’s form checks completely changed my physique. Best strength floor in Sector 18—zero ego, pure results.' },
    { id: 'r-2', name: 'Priya Nair', badge: 'Annual Member • Strength', rating: 5, text: 'Super hygienic, world-class calibrated machines, and the trainers actually care about your technique. Having WhatsApp support makes scheduling effortless.' },
    { id: 'r-3', name: 'Rohan Malhotra', badge: 'Gained 6 kg Lean Muscle', rating: 5, text: '1-on-1 coaching at Compylo Gym fixed my deadlift and squat mechanics in week one. The red-black atmosphere keeps you locked in every session.' },
    { id: 'r-4', name: 'Meera Kapoor', badge: 'Pro Transformation', rating: 5, text: 'Love the Machines Guide on the website—as a beginner I never felt lost. Plus the InBody scans every two weeks keep me accountable.' }
  ],
  trainers: [
    { id: 't-1', name: 'Karanveer Gill', role: 'Strength & Powerlifting Coach', exp: '8 Yrs • National Medalist', specialty: 'Squat, Bench & Deadlift Biomechanics', initials: 'KG' },
    { id: 't-2', name: 'Rhea Deshmukh', role: 'Fat Loss & HIIT Specialist', exp: '6 Yrs • ACE Certified', specialty: 'Metabolic Conditioning & Core', initials: 'RD' },
    { id: 't-3', name: 'Siddharth Nair', role: 'Mobility & Injury Rehab', exp: '7 Yrs • DPT / FMS', specialty: 'Posture Correction & Joint Longevity', initials: 'SN' },
    { id: 't-4', name: 'Zoya Khan', role: 'Functional Turf & Boxing', exp: '5 Yrs • Boxing & Kettlebell Pro', specialty: 'Agility, Battle Ropes & Stamina', initials: 'ZK' }
  ]
};

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = structuredClone(DEFAULT_DATA);
      saveStore(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_DATA), ...parsed };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

export function saveStore(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event('compylo-store-updated'));
}

export function resetStore() {
  const fresh = structuredClone(DEFAULT_DATA);
  saveStore(fresh);
  return fresh;
}

export function getWhatsAppUrl(data, message) {
  const num = (data?.settings?.whatsappNumber || '919876543210').replace(/\D/g, '');
  const text = encodeURIComponent(message || `Hi ${data?.settings?.gymName || 'Compylo Gym'}! I want to know more.`);
  return `https://wa.me/${num}?text=${text}`;
}

export function calculateDietPlan(data, age, weight, goalKey) {
  const template = data.dietPlans[goalKey] || data.dietPlans.maintenance;
  const safeAge = Math.max(14, Math.min(80, Number(age) || 25));
  const safeWeight = Math.max(35, Math.min(200, Number(weight) || 70));

  const kcalPerKg = Number(template.kcalPerKg || 28);
  const youngFactor = Number(template.youngAgeFactor || 1.05);
  const seniorFactor = Number(template.seniorAgeFactor || 0.92);
  const ageFactor = safeAge < 25 ? youngFactor : safeAge <= 40 ? 1.0 : seniorFactor;
  const goalOffset =
    template.goalCalorieOffset !== undefined
      ? Number(template.goalCalorieOffset)
      : goalKey === 'fat_loss'
      ? -350
      : goalKey === 'muscle_gain'
      ? 350
      : 0;
  const calories = Math.max(1350, Math.min(3800, Math.round((safeWeight * kcalPerKg + goalOffset) * ageFactor)));

  const proteinGrams = Math.round(safeWeight * (template.proteinPerKg || 1.8));
  const fatsGrams = Math.round((calories * ((template.fatsPercent || 25) / 100)) / 9);
  const carbsGrams = Math.max(60, Math.round((calories - proteinGrams * 4 - fatsGrams * 9) / 4));
  const waterLiters = (safeWeight * 0.04).toFixed(1);

  const ageAdvice =
    safeAge < 22
      ? 'High metabolic bracket: prioritize whole-food carbs around training and 8+ hrs sleep.'
      : safeAge >= 40
      ? 'Longevity bracket: prioritize lean protein, omega-3s, hydration, and warm-up mobility.'
      : 'Prime performance bracket: pair consistent progressive overload with steady protein timing.';

  return {
    template,
    age: safeAge,
    weight: safeWeight,
    goalKey,
    calories,
    proteinGrams,
    carbsGrams,
    fatsGrams,
    waterLiters,
    ageAdvice
  };
}

export function createAdminSession(email) {
  const token = {
    email,
    issuedAt: Date.now(),
    expiresAt: Date.now() + 1000 * 60 * 60 * 8 // 8 hours
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(token));
  return token;
}

export function getAdminSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() > parsed.expiresAt) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  sessionStorage.removeItem(SESSION_KEY);
}
