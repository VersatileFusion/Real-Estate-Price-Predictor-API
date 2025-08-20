const express = require('express');
const router = express.Router();
const { User } = require('../models/user');
const jwt = require('jsonwebtoken');
const smsService = require('../utils/smsService');

// Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';
const JWT_EXPIRES_IN = '7d';

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, phoneNumber: user.phoneNumber, isVerified: user.isVerified },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'لطفا وارد حساب کاربری خود شوید' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'توکن نامعتبر است' });
    }
    req.user = user;
    next();
  });
};

// Register: Step 1 - Request verification code
router.post('/register/request-code', async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ error: 'شماره موبایل الزامی است' });
    }

    // Format phone number (remove spaces, ensure it has correct format)
    const formattedPhoneNumber = phoneNumber.replace(/\s+/g, '');
    if (!/^(0|98|\+98)9\d{9}$/.test(formattedPhoneNumber)) {
      return res.status(400).json({ error: 'فرمت شماره موبایل صحیح نیست' });
    }

    // Check if user already exists
    let user = await User.findOne({ phoneNumber: formattedPhoneNumber });
    const isNewUser = !user;

    if (!user) {
      // Create new user if not exists
      user = new User({
        phoneNumber: formattedPhoneNumber,
        password: Math.random().toString(36).slice(-8), // Temporary password
        isVerified: false
      });
    }

    // Generate verification code
    const verificationCode = user.generateVerificationCode();
    await user.save();

    // Send verification code via SMS.ir
    const smsSent = await smsService.sendVerificationCode(
      formattedPhoneNumber,
      verificationCode
    );

    if (!smsSent) {
      console.error(`Failed to send SMS to ${formattedPhoneNumber}`);
      // We'll still return success to the client for testing purposes,
      // but in production you might want to handle this differently
    }

    res.json({
      message: `کد تایید به شماره ${formattedPhoneNumber} ارسال شد`,
      isNewUser
    });
  } catch (error) {
    console.error('Error in register/request-code:', error);
    res.status(500).json({ error: 'خطا در ارسال کد تایید' });
  }
});

// Register: Step 2 - Verify code and complete registration
router.post('/register/verify', async (req, res) => {
  try {
    const { phoneNumber, verificationCode, name, email, password } = req.body;

    if (!phoneNumber || !verificationCode) {
      return res.status(400).json({ error: 'شماره موبایل و کد تایید الزامی است' });
    }

    // Find user
    const user = await User.findOne({ phoneNumber });
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    // Verify code
    if (!user.verifyCode(verificationCode)) {
      return res.status(400).json({ error: 'کد تایید نامعتبر یا منقضی شده است' });
    }

    // Update user profile if additional information is provided
    if (name) user.name = name;
    if (email) user.email = email;
    if (password) user.password = password;

    user.isVerified = true;
    user.verificationCode = undefined; // Clear verification code
    await user.save();

    // Generate token
    const token = generateToken(user);

    res.json({
      message: 'ثبت نام با موفقیت انجام شد',
      token,
      user: {
        id: user._id,
        phoneNumber: user.phoneNumber,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Error in register/verify:', error);
    res.status(500).json({ error: 'خطا در تکمیل ثبت نام' });
  }
});

// Login: Step 1 - Request verification code
router.post('/login/request-code', async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ error: 'شماره موبایل الزامی است' });
    }

    // Find user
    const user = await User.findOne({ phoneNumber });
    if (!user) {
      return res.status(404).json({ 
        error: 'کاربری با این شماره موبایل یافت نشد',
        shouldRegister: true
      });
    }

    // Generate verification code
    const verificationCode = user.generateVerificationCode();
    await user.save();

    // Send verification code via SMS.ir
    const smsSent = await smsService.sendVerificationCode(
      phoneNumber,
      verificationCode
    );

    if (!smsSent) {
      console.error(`Failed to send SMS to ${phoneNumber}`);
      // We'll still return success to the client for testing purposes,
      // but in production you might want to handle this differently
    }

    res.json({
      message: `کد تایید به شماره ${phoneNumber} ارسال شد`
    });
  } catch (error) {
    console.error('Error in login/request-code:', error);
    res.status(500).json({ error: 'خطا در ارسال کد تایید' });
  }
});

// Login: Step 2 - Verify code and login
router.post('/login/verify', async (req, res) => {
  try {
    const { phoneNumber, verificationCode } = req.body;

    if (!phoneNumber || !verificationCode) {
      return res.status(400).json({ error: 'شماره موبایل و کد تایید الزامی است' });
    }

    // Find user
    const user = await User.findOne({ phoneNumber });
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    // Verify code
    if (!user.verifyCode(verificationCode)) {
      return res.status(400).json({ error: 'کد تایید نامعتبر یا منقضی شده است' });
    }

    user.verificationCode = undefined; // Clear verification code
    await user.save();

    // Generate token
    const token = generateToken(user);

    res.json({
      message: 'ورود موفقیت آمیز',
      token,
      user: {
        id: user._id,
        phoneNumber: user.phoneNumber,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Error in login/verify:', error);
    res.status(500).json({ error: 'خطا در ورود به حساب کاربری' });
  }
});

// Protected route - Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password -verificationCode');
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    res.json(user);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'خطا در دریافت اطلاعات کاربر' });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, email } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    
    if (name) user.name = name;
    if (email) user.email = email;
    
    await user.save();
    
    res.json({
      message: 'پروفایل با موفقیت بروزرسانی شد',
      user: {
        id: user._id,
        phoneNumber: user.phoneNumber,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'خطا در بروزرسانی اطلاعات کاربر' });
  }
});

// Save a property to favorites
router.post('/saved-properties', authenticateToken, async (req, res) => {
  try {
    const { propertyId } = req.body;
    
    if (!propertyId) {
      return res.status(400).json({ error: 'شناسه ملک الزامی است' });
    }
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    
    // Check if property is already saved
    if (user.savedProperties.includes(propertyId)) {
      return res.status(400).json({ error: 'این ملک قبلا ذخیره شده است' });
    }
    
    user.savedProperties.push(propertyId);
    await user.save();
    
    res.json({
      message: 'ملک با موفقیت ذخیره شد',
      savedProperties: user.savedProperties
    });
  } catch (error) {
    console.error('Error saving property:', error);
    res.status(500).json({ error: 'خطا در ذخیره ملک' });
  }
});

// Get saved properties
router.get('/saved-properties', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('savedProperties');
    
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    
    res.json(user.savedProperties);
  } catch (error) {
    console.error('Error fetching saved properties:', error);
    res.status(500).json({ error: 'خطا در دریافت املاک ذخیره شده' });
  }
});

// Remove property from favorites
router.delete('/saved-properties/:propertyId', authenticateToken, async (req, res) => {
  try {
    const { propertyId } = req.params;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    
    user.savedProperties = user.savedProperties.filter(
      id => id.toString() !== propertyId
    );
    
    await user.save();
    
    res.json({
      message: 'ملک با موفقیت از لیست حذف شد',
      savedProperties: user.savedProperties
    });
  } catch (error) {
    console.error('Error removing saved property:', error);
    res.status(500).json({ error: 'خطا در حذف ملک از لیست ذخیره شده' });
  }
});

// Add recent search
router.post('/recent-searches', authenticateToken, async (req, res) => {
  try {
    const { criteria } = req.body;
    
    if (!criteria) {
      return res.status(400).json({ error: 'معیارهای جستجو الزامی است' });
    }
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    
    // Add new search to the beginning of the array
    user.recentSearches.unshift({ criteria });
    
    // Keep only the 10 most recent searches
    if (user.recentSearches.length > 10) {
      user.recentSearches = user.recentSearches.slice(0, 10);
    }
    
    await user.save();
    
    res.json({
      message: 'جستجو با موفقیت ذخیره شد',
      recentSearches: user.recentSearches
    });
  } catch (error) {
    console.error('Error saving search:', error);
    res.status(500).json({ error: 'خطا در ذخیره جستجو' });
  }
});

// Get recent searches
router.get('/recent-searches', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }
    
    res.json(user.recentSearches);
  } catch (error) {
    console.error('Error fetching recent searches:', error);
    res.status(500).json({ error: 'خطا در دریافت جستجوهای اخیر' });
  }
});

module.exports = { router, authenticateToken }; 