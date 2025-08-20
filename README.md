# Real Estate Price Predictor API / API پیش‌بینی قیمت املاک

[English](#english) | [فارسی](#persian)

---

## English

A Node.js application built with Express and MongoDB that predicts real estate prices using data from the [Divar Real Estate Ads dataset](https://huggingface.co/datasets/divaroffical/real_estate_ads).

### Features

- Property price predictions based on similar properties in the dataset
- RESTful API for property data access
- Handles 1 million+ property records from Iran's largest classifieds platform
- SMS authentication using SMS.ir service

### Prerequisites

- Node.js (v14+)
- MongoDB (v4+)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd real-estate-predictor
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy `.env.example` to `.env` (or create a new `.env` file)
   - Update MongoDB connection details in `.env` file

4. Data:
   The application expects data to be already stored in MongoDB at:
   ```
   mongodb://localhost:27017/cahndtoman/divar
   ```

### Usage

#### Starting the server

Development mode with auto-restart:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The API will be available at `http://localhost:3000`.

#### API Endpoints

##### Predict Property Price

```http
POST /api/properties/predict
```

Request body example:
```json
{
  "property_type": "apartment-sell",
  "city_slug": "tehran",
  "neighborhood_slug": "gholhak",
  "building_size": 80,
  "rooms_count": "2",
  "has_elevator": true,
  "has_parking": true,
  "floor": "3"
}
```

Response example:
```json
{
  "predicted_price": 8750000000,
  "currency": "IRR",
  "input_parameters": {
    "property_type": "apartment-sell",
    "city_slug": "tehran",
    "neighborhood_slug": "gholhak",
    "building_size": 80,
    "rooms_count": "2",
    "has_elevator": true,
    "has_parking": true,
    "floor": "3"
  }
}
```

##### Get Property Listings

```http
GET /api/properties?city=tehran&property_type=apartment-sell&limit=10
```

Query parameters:
- `city`: City slug (e.g., tehran, isfahan)
- `property_type`: Property type (e.g., apartment-sell, house-villa-sell)
- `limit`: Maximum number of results (default: 10)

### Data Source

This application uses the Divar Real Estate Ads dataset from HuggingFace, which contains over 1 million property listings from Iran's largest classifieds platform.

### SMS Authentication

This project uses SMS.ir for phone number verification. To set up SMS.ir integration:

1. Create an account at [SMS.ir](https://sms.ir/)
2. Get your API Key from the SMS.ir dashboard
3. Set up a line number for sending messages
4. (Optional) Create a verification template for more professional messages
5. Update your `.env` file with the following settings:

```env
SMSIR_API_KEY=your_api_key_from_sms_ir
SMSIR_LINE_NUMBER=your_line_number
SMSIR_TEMPLATE_ID=your_template_id_if_using_templates
```

#### SMS.ir API Documentation

For more details on SMS.ir API integration, refer to their official documentation:
- [SMS.ir API Documentation](https://app.sms.ir/developers/documentation)

#### Testing Without SMS

In development mode, actual SMS sending is skipped, and verification codes are printed to the console. This allows you to test without actual SMS costs.

---

## فارسی

یک اپلیکیشن Node.js ساخته شده با Express و MongoDB که قیمت املاک را با استفاده از داده‌های [مجموعه داده آگهی‌های املاک دیوار](https://huggingface.co/datasets/divaroffical/real_estate_ads) پیش‌بینی می‌کند.

### ویژگی‌ها

- پیش‌بینی قیمت ملک بر اساس املاک مشابه در مجموعه داده
- API RESTful برای دسترسی به داده‌های املاک
- مدیریت بیش از 1 میلیون رکورد ملک از بزرگترین پلتفرم آگهی‌های ایران
- احراز هویت با پیامک با استفاده از سرویس SMS.ir

### پیش‌نیازها

- Node.js (نسخه 14+)
- MongoDB (نسخه 4+)
- npm یا yarn

### نصب

1. کلون کردن مخزن:
   ```bash
   git clone <repository-url>
   cd real-estate-predictor
   ```

2. نصب وابستگی‌ها:
   ```bash
   npm install
   ```

3. تنظیم متغیرهای محیطی:
   - کپی کردن `.env.example` به `.env` (یا ایجاد فایل `.env` جدید)
   - به‌روزرسانی جزئیات اتصال MongoDB در فایل `.env`

4. داده‌ها:
   اپلیکیشن انتظار دارد که داده‌ها قبلاً در MongoDB ذخیره شده باشند در:
   ```
   mongodb://localhost:27017/cahndtoman/divar
   ```

### استفاده

#### راه‌اندازی سرور

حالت توسعه با راه‌اندازی مجدد خودکار:
```bash
npm run dev
```

حالت تولید:
```bash
npm start
```

API در آدرس `http://localhost:3000` در دسترس خواهد بود.

#### نقاط پایانی API

##### پیش‌بینی قیمت ملک

```http
POST /api/properties/predict
```

مثال بدنه درخواست:
```json
{
  "property_type": "apartment-sell",
  "city_slug": "tehran",
  "neighborhood_slug": "gholhak",
  "building_size": 80,
  "rooms_count": "2",
  "has_elevator": true,
  "has_parking": true,
  "floor": "3"
}
```

مثال پاسخ:
```json
{
  "predicted_price": 8750000000,
  "currency": "IRR",
  "input_parameters": {
    "property_type": "apartment-sell",
    "city_slug": "tehran",
    "neighborhood_slug": "gholhak",
    "building_size": 80,
    "rooms_count": "2",
    "has_elevator": true,
    "has_parking": true,
    "floor": "3"
  }
}
```

##### دریافت لیست املاک

```http
GET /api/properties?city=tehran&property_type=apartment-sell&limit=10
```

پارامترهای پرس و جو:
- `city`: نام شهر (مثل: tehran, isfahan)
- `property_type`: نوع ملک (مثل: apartment-sell, house-villa-sell)
- `limit`: حداکثر تعداد نتایج (پیش‌فرض: 10)

### منبع داده

این اپلیکیشن از مجموعه داده آگهی‌های املاک دیوار از HuggingFace استفاده می‌کند که شامل بیش از 1 میلیون آگهی ملک از بزرگترین پلتفرم آگهی‌های ایران است.

### احراز هویت با پیامک

این پروژه از SMS.ir برای تأیید شماره تلفن استفاده می‌کند. برای راه‌اندازی یکپارچه‌سازی SMS.ir:

1. ایجاد حساب کاربری در [SMS.ir](https://sms.ir/)
2. دریافت کلید API از داشبورد SMS.ir
3. تنظیم شماره خط برای ارسال پیام‌ها
4. (اختیاری) ایجاد قالب تأیید برای پیام‌های حرفه‌ای‌تر
5. به‌روزرسانی فایل `.env` با تنظیمات زیر:

```env
SMSIR_API_KEY=your_api_key_from_sms_ir
SMSIR_LINE_NUMBER=your_line_number
SMSIR_TEMPLATE_ID=your_template_id_if_using_templates
```

#### مستندات API SMS.ir

برای جزئیات بیشتر در مورد یکپارچه‌سازی API SMS.ir، به مستندات رسمی آن‌ها مراجعه کنید:
- [مستندات API SMS.ir](https://app.sms.ir/developers/documentation)

#### تست بدون پیامک

در حالت توسعه، ارسال واقعی پیامک رد می‌شود و کدهای تأیید در کنسول چاپ می‌شوند. این به شما امکان می‌دهد بدون هزینه واقعی پیامک تست کنید.

---

## License / مجوز

Copyright (c) 2024 Erfan Ahmadvand

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

## Contact / تماس

**Erfan Ahmadvand**  
Phone: +989109924707

---

## مجوز

حق چاپ (c) 2024 عرفان احمدوند

با این مجوز، رایگان، به هر شخصی که نسخه‌ای از این نرم‌افزار و فایل‌های مستندات مرتبط (نرم‌افزار) را دریافت می‌کند، اجازه داده می‌شود تا بدون محدودیت با نرم‌افزار کار کند، از جمله بدون محدودیت حقوق استفاده، کپی، تغییر، ادغام، انتشار، توزیع، صدور مجوز فرعی و/یا فروش نسخه‌های نرم‌افزار، و به اشخاصی که نرم‌افزار به آن‌ها ارائه می‌شود اجازه دهد تا این کار را انجام دهند، مشروط بر شرایط زیر:

اعلان حق چاپ بالا و این اعلان مجوز باید در تمام نسخه‌ها یا بخش‌های قابل توجه نرم‌افزار گنجانده شود.

نرم‌افزار "همانطور که هست" ارائه می‌شود، بدون هیچ گونه ضمانت، صریح یا ضمنی، از جمله اما نه محدود به ضمانت‌های قابلیت فروش، تناسب برای هدف خاص و عدم نقض. در هیچ رویدادی نویسندگان یا دارندگان حق چاپ مسئول هیچ ادعا، خسارت یا مسئولیت دیگری نخواهند بود، خواه در اقدام قرارداد، خطا یا غیره، ناشی از، خارج از یا در ارتباط با نرم‌افزار یا استفاده یا معاملات دیگر در نرم‌افزار باشد. 