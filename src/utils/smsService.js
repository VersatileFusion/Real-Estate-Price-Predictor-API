require('dotenv').config();
const axios = require('axios');

/**
 * SMS.ir service integration for sending verification codes
 */
class SmsIrService {
  constructor() {
    this.apiKey = process.env.SMSIR_API_KEY;
    this.lineNumber = process.env.SMSIR_LINE_NUMBER;
    this.secretKey = process.env.SMSIR_SECRET_KEY;
    this.baseUrl = 'https://api.sms.ir/v1';
    
    if (!this.apiKey) {
      console.warn('SMSIR_API_KEY not found in environment variables. SMS service may not work correctly.');
    }
    
    if (!this.lineNumber) {
      console.warn('SMSIR_LINE_NUMBER not found in environment variables. Using default line number.');
      this.lineNumber = '5000XXXXXX'; // Default line number (replace with your actual line number)
    }
    
    console.log('SMS.ir service initialized with API key:', this.apiKey ? '✓ Found' : '✗ Missing');
    console.log('SMS.ir service initialized with line number:', this.lineNumber);
  }

  /**
   * Send verification code via SMS.ir
   * @param {string} phoneNumber - Recipient phone number
   * @param {string} code - Verification code
   * @returns {Promise<boolean>} - Success status
   */
  async sendVerificationCode(phoneNumber, code) {
    try {
      // Format phone number (remove +98 prefix if exists)
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Check if we should use sandbox mode (for development)
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[DEV MODE] Sending verification code to ${formattedPhone}: ${code}`);
        return true;
      }
      
      // Use regular SMS sending
      return await this.sendSms(formattedPhone, `کد تایید چند تومان: ${code}`);
    } catch (error) {
      console.error('Error sending verification SMS:', error.message);
      return false;
    }
  }

  /**
   * Format phone number to standard format expected by SMS.ir
   * @param {string} phoneNumber - Phone number to format
   * @returns {string} - Formatted phone number
   */
  formatPhoneNumber(phoneNumber) {
    // Remove any non-digit characters
    let digits = phoneNumber.replace(/\D/g, '');
    
    // Remove leading 0 if exists
    if (digits.startsWith('0')) {
      digits = digits.substring(1);
    }
    
    // Remove 98 country code if exists
    if (digits.startsWith('98')) {
      digits = digits.substring(2);
    }
    
    // Add standard format (usually just the 9-digit part without country code)
    return digits;
  }

  /**
   * Send a direct SMS message using SMS.ir API
   * @param {string} mobile - Recipient mobile number
   * @param {string} message - Message content
   * @returns {Promise<boolean>} - Success status
   */
  async sendSms(mobile, message) {
    try {
      // Request headers
      const headers = {
        'Content-Type': 'application/json',
        'X-API-KEY': this.apiKey
      };
      
      // Request payload
      const data = {
        lineNumber: this.lineNumber,
        messageText: message,
        mobiles: [mobile],
        sendDateTime: null // Send immediately
      };
      
      // Make API request
      const response = await axios.post(
        `${this.baseUrl}/send/bulk`,
        data,
        { headers }
      );
      
      // Check response status
      if (response.data.status === 1) {
        console.log(`SMS sent successfully to ${mobile}`);
        return true;
      } else {
        console.error('SMS.ir API error:', response.data.message);
        return false;
      }
    } catch (error) {
      console.error('Error sending SMS:', error.response?.data || error.message);
      return false;
    }
  }

  /**
   * Send verification code using SMS.ir template system (ultraFast)
   * Requires setting up a verification template in SMS.ir panel
   * @param {string} mobile - Recipient mobile number
   * @param {string} code - Verification code
   * @returns {Promise<boolean>} - Success status
   */
  async sendVerificationViaTemplate(mobile, code) {
    try {
      // Format mobile number
      const formattedMobile = this.formatPhoneNumber(mobile);
      
      // Request headers
      const headers = {
        'Content-Type': 'application/json',
        'X-API-KEY': this.apiKey
      };
      
      // Request payload for template-based verification
      const data = {
        mobile: formattedMobile,
        templateId: process.env.SMSIR_TEMPLATE_ID || '100000', // Replace with your template ID
        parameters: [
          {
            name: 'Code',
            value: code
          }
        ]
      };
      
      // Make API request
      const response = await axios.post(
        `${this.baseUrl}/send/verify`,
        data,
        { headers }
      );
      
      // Check response status
      if (response.data.status === 1) {
        console.log(`Verification SMS sent successfully to ${mobile}`);
        return true;
      } else {
        console.error('SMS.ir API error:', response.data.message);
        return false;
      }
    } catch (error) {
      console.error('Error sending verification SMS:', error.response?.data || error.message);
      return false;
    }
  }
}

// Create a singleton instance
const smsService = new SmsIrService();

module.exports = smsService; 