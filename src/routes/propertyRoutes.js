const express = require("express");
const router = express.Router();
const { Property } = require("../models/property");

// Match property and return financial values
router.post("/match", async (req, res) => {
  try {
    console.log("Received request body:", JSON.stringify(req.body, null, 2));

    const {
      property_type,
      city_slug,
      neighborhood_slug,
      building_size,
      rooms_count,
      has_elevator,
      has_parking,
      floor,
    } = req.body;

    // Input validation
    if (!property_type || !city_slug || !building_size) {
      return res
        .status(400)
        .json({ error: "لطفاً اطلاعات ضروری ملک را وارد کنید" });
    }

    // Build the MongoDB query to find similar properties
    const query = {
      city_slug: city_slug,
    };

    // Add building size range (within 20% of the input)
    if (building_size) {
      const buildingSize = parseFloat(building_size);
      query.building_size = {
        $gte: buildingSize * 0.8,
        $lte: buildingSize * 1.2,
      };
    }

    // Add optional filters if they exist
    if (neighborhood_slug) {
      query.neighborhood_slug = neighborhood_slug;
    }

    if (rooms_count) {
      query.rooms_count = rooms_count;
    }

    if (has_elevator === true || has_elevator === "true") {
      query.has_elevator = true;
    }

    if (has_parking === true || has_parking === "true") {
      query.has_parking = true;
    }

    if (floor) {
      query.floor = floor;
    }

    console.log("Query:", JSON.stringify(query, null, 2));

    // Find similar properties
    const similarProperties = await Property.find(query).limit(10).exec();
    
    console.log(`Found ${similarProperties.length} similar properties`);
    
    // Debug: Check if properties have coordinates
    const propertiesWithCoords = similarProperties.filter(
      p => p.location_latitude && p.location_longitude
    );
    console.log(`Properties with coordinates: ${propertiesWithCoords.length} out of ${similarProperties.length}`);
    
    // If coordinates are missing, log a sample property
    if (propertiesWithCoords.length === 0 && similarProperties.length > 0) {
      console.log('Sample property (showing available fields):', 
        Object.keys(similarProperties[0]._doc).reduce((obj, key) => {
          if (similarProperties[0][key]) obj[key] = typeof similarProperties[0][key];
          return obj;
        }, {})
      );
    }

    if (similarProperties && similarProperties.length > 0) {
      console.log(`Found ${similarProperties.length} similar properties`);

      // Process each property and calculate scores
      const processedProperties = similarProperties.map((property) => {
        // Calculate similarity score
        let score = 100; // Start with perfect score

        // Size difference penalty (up to -20 points)
        const sizeDiff = Math.abs(
          property.building_size - parseFloat(building_size)
        );
        const sizeScore = Math.max(
          0,
          20 - (sizeDiff / parseFloat(building_size)) * 20
        );
        score -= 20 - sizeScore;

        // Room count mismatch penalty (-10 points)
        if (rooms_count && property.rooms_count !== rooms_count) {
          score -= 10;
        }

        // Floor mismatch penalty (-5 points)
        if (floor && property.floor !== floor) {
          score -= 5;
        }

        // Amenities mismatch penalty (-5 points each)
        if (has_elevator && !property.has_elevator) {
          score -= 5;
        }
        if (has_parking && !property.has_parking) {
          score -= 5;
        }

        // Prepare response based on property type
        let propertyData;
        if (
          property.cat2_slug === "residential-sell" ||
          property.cat3_slug === "apartment-sell"
        ) {
          const propertyValue = property.price_value || 0;
          propertyData = {
            price_value: propertyValue,
            rent_value: Math.round((propertyValue * 0.01) / 12), // Estimated monthly rent (1% annual)
            credit_value: Math.round(propertyValue * 0.3), // Estimated deposit (30% of value)
            transformable_rent: Math.round((propertyValue * 0.015) / 12), // Higher rent option
            transformable_credit: Math.round(propertyValue * 0.15), // Lower deposit option
            property_type: "sale",
            sale_price: propertyValue,
          };
        } else {
          propertyData = {
            rent_value:
              property.rent_price_on_regular_days || property.rent_value || 0,
            credit_value: property.credit_value || 0,
            transformable_rent:
              property.rent_price_on_special_days ||
              property.transformable_rent ||
              0,
            transformable_credit: property.transformable_credit || 0,
            property_type: "rental",
          };
        }

        // Return combined data
        return {
          ...propertyData,
          _id: property._id,
          cat2_slug: property.cat2_slug,
          cat3_slug: property.cat3_slug,
          city_slug: property.city_slug,
          neighborhood_slug: property.neighborhood_slug,
          building_size: property.building_size,
          rooms_count: property.rooms_count,
          floor: property.floor,
          construction_year: property.construction_year,
          has_elevator: property.has_elevator,
          has_parking: property.has_parking,
          similarity_score: Math.round(score),
          title: property.title,
          description: property.description,
        };
      });

      // Sort by similarity score
      processedProperties.sort(
        (a, b) => b.similarity_score - a.similarity_score
      );

      console.log("Sending response with multiple properties");
      return res.json({
        total_found: processedProperties.length,
        properties: processedProperties,
      });
    } else {
      console.log("No exact match found, trying relaxed query...");
      // Try with a more relaxed query if no exact match is found
      const relaxedQuery = {
        city_slug: city_slug,
      };

      if (building_size) {
        const buildingSize = parseFloat(building_size);
        relaxedQuery.building_size = {
          $gte: buildingSize * 0.7,
          $lte: buildingSize * 1.3,
        };
      }

      console.log("Relaxed query:", JSON.stringify(relaxedQuery, null, 2));
      const relaxedMatch = await Property.findOne(relaxedQuery).exec();

      if (relaxedMatch) {
        console.log(
          "Found property with relaxed query:",
          JSON.stringify(relaxedMatch, null, 2)
        );

        let response;
        if (
          relaxedMatch.cat2_slug === "residential-sell" ||
          relaxedMatch.cat3_slug === "apartment-sell"
        ) {
          // For sale properties, calculate estimated rental values
          const propertyValue = relaxedMatch.price_value || 0;
          response = {
            price_value: propertyValue,
            rent_value: Math.round((propertyValue * 0.01) / 12), // Estimated monthly rent (1% annual)
            credit_value: Math.round(propertyValue * 0.3), // Estimated deposit (30% of value)
            transformable_rent: Math.round((propertyValue * 0.015) / 12), // Higher rent option
            transformable_credit: Math.round(propertyValue * 0.15), // Lower deposit option
            property_type: "sale",
            sale_price: propertyValue,
          };
        } else {
          // For rental properties, use actual rental values
          response = {
            rent_value:
              relaxedMatch.rent_price_on_regular_days ||
              relaxedMatch.rent_value ||
              0,
            credit_value: relaxedMatch.credit_value || 0,
            transformable_rent:
              relaxedMatch.rent_price_on_special_days ||
              relaxedMatch.transformable_rent ||
              0,
            transformable_credit: relaxedMatch.transformable_credit || 0,
            property_type: "rental",
          };
        }

        // Add common property details
        response = {
          ...response,
          _id: relaxedMatch._id,
          cat2_slug: relaxedMatch.cat2_slug,
          cat3_slug: relaxedMatch.cat3_slug,
          city_slug: relaxedMatch.city_slug,
          neighborhood_slug: relaxedMatch.neighborhood_slug,
          building_size: relaxedMatch.building_size,
          rooms_count: relaxedMatch.rooms_count,
          floor: relaxedMatch.floor,
          construction_year: relaxedMatch.construction_year,
          match_type: "relaxed",
        };

        console.log(
          "Sending relaxed response:",
          JSON.stringify(response, null, 2)
        );
        return res.json(response);
      } else {
        // If still no match, try to find the closest property in the entire database
        // using a scoring system based on the most important factors

        // First, try to find properties in the same city and with similar size
        const buildingSize = parseFloat(building_size);
        const minSize = buildingSize * 0.5;
        const maxSize = buildingSize * 1.5;

        // Get all properties in the same city with similar size
        const allProperties = await Property.find({
          city_slug: city_slug,
          building_size: { $gte: minSize, $lte: maxSize },
        })
          .limit(100)
          .exec();

        if (allProperties.length > 0) {
          // Score each property based on similarity
          const scoredProperties = allProperties.map((property) => {
            let score = 0;

            // Property type match (highest weight)
            if (property.cat2_slug === property_type) {
              score += 5;
            }

            // Size similarity (weighted by how close it is)
            const sizeDiff = Math.abs(property.building_size - buildingSize);
            const sizeScore = Math.max(0, 5 - (sizeDiff / buildingSize) * 5);
            score += sizeScore;

            // Room count match
            if (property.rooms_count === rooms_count) {
              score += 3;
            }

            // Neighborhood match
            if (property.neighborhood_slug === neighborhood_slug) {
              score += 2;
            }

            // Floor match
            if (property.floor === floor) {
              score += 1;
            }

            // Amenities match
            if (has_elevator && property.has_elevator) {
              score += 1;
            }

            if (has_parking && property.has_parking) {
              score += 1;
            }

            return { property, score };
          });

          // Sort by score (highest first)
          scoredProperties.sort((a, b) => b.score - a.score);

          // Get the highest scored property
          const bestMatch = scoredProperties[0].property;

          return res.json({
            rent_value: bestMatch.rent_value,
            credit_value: bestMatch.credit_value,
            transformable_rent: bestMatch.transformable_rent,
            transformable_credit: bestMatch.transformable_credit,

            // Include some property details for reference
            _id: bestMatch._id,
            cat2_slug: bestMatch.cat2_slug,
            cat3_slug: bestMatch.cat3_slug,
            city_slug: bestMatch.city_slug,
            neighborhood_slug: bestMatch.neighborhood_slug,
            building_size: bestMatch.building_size,
            rooms_count: bestMatch.rooms_count,
            floor: bestMatch.floor,
            construction_year: bestMatch.construction_year,

            // Include match score for transparency
            match_score: scoredProperties[0].score,
          });
        } else {
          // If still no match, try to find any property in the same city
          const cityProperty = await Property.findOne({
            city_slug: city_slug,
          }).exec();

          if (cityProperty) {
            return res.json({
              rent_value: cityProperty.rent_value,
              credit_value: cityProperty.credit_value,
              transformable_rent: cityProperty.transformable_rent,
              transformable_credit: cityProperty.transformable_credit,

              // Include some property details for reference
              _id: cityProperty._id,
              cat2_slug: cityProperty.cat2_slug,
              cat3_slug: cityProperty.cat3_slug,
              city_slug: cityProperty.city_slug,
              neighborhood_slug: cityProperty.neighborhood_slug,
              building_size: cityProperty.building_size,
              rooms_count: cityProperty.rooms_count,
              floor: cityProperty.floor,
              construction_year: cityProperty.construction_year,

              // Indicate this is a city-only match
              match_type: "city_only",
            });
          } else {
            // If still no match, get any property from the database
            const anyProperty = await Property.findOne().exec();

            if (anyProperty) {
              return res.json({
                rent_value: anyProperty.rent_value,
                credit_value: anyProperty.credit_value,
                transformable_rent: anyProperty.transformable_rent,
                transformable_credit: anyProperty.transformable_credit,

                // Include some property details for reference
                _id: anyProperty._id,
                cat2_slug: anyProperty.cat2_slug,
                cat3_slug: anyProperty.cat3_slug,
                city_slug: anyProperty.city_slug,
                neighborhood_slug: anyProperty.neighborhood_slug,
                building_size: anyProperty.building_size,
                rooms_count: anyProperty.rooms_count,
                floor: anyProperty.floor,
                construction_year: anyProperty.construction_year,

                // Indicate this is a random match
                match_type: "random",
              });
            } else {
              return res.status(404).json({
                error: "هیچ ملکی در پایگاه داده یافت نشد",
              });
            }
          }
        }
      }
    }
  } catch (error) {
    console.error("Error matching property:", error);
    res.status(500).json({ error: "خطا در سرور هنگام جستجوی ملک مشابه" });
  }
});

// Get property price prediction
router.post("/predict", async (req, res) => {
  try {
    const {
      property_type,
      city_slug,
      neighborhood_slug,
      building_size,
      rooms_count,
      building_age,
      has_elevator,
      has_parking,
      floor,
    } = req.body;

    // Input validation
    if (!property_type || !city_slug || !building_size) {
      return res
        .status(400)
        .json({ error: "لطفاً اطلاعات ضروری ملک را وارد کنید" });
    }

    // Build the MongoDB query to find similar properties
    const query = {
      cat2_slug: property_type,
      city_slug: city_slug,
      building_size: { $gte: building_size * 0.8, $lte: building_size * 1.2 },
    };

    // Add optional filters if they exist
    if (neighborhood_slug) {
      query.neighborhood_slug = neighborhood_slug;
    }

    if (rooms_count) {
      query.rooms_count = rooms_count;
    }

    // Use MongoDB aggregation to calculate average price
    const result = await Property.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          predicted_price: { $avg: "$price_value" },
        },
      },
    ]);

    if (result.length > 0 && result[0].predicted_price) {
      return res.json({
        predicted_price: result[0].predicted_price,
        currency: "تومان",
        input_parameters: req.body,
      });
    } else {
      // Not enough data to predict
      return res.status(404).json({
        error:
          "اطلاعات کافی برای پیش‌بینی قیمت با پارامترهای داده شده وجود ندارد",
        input_parameters: req.body,
      });
    }
  } catch (error) {
    console.error("Error predicting property price:", error);
    res.status(500).json({ error: "خطا در سرور هنگام پیش‌بینی قیمت" });
  }
});

// Get property listings (for reference)
router.get("/", async (req, res) => {
  try {
    const { city, property_type, limit = 10 } = req.query;

    const query = {};

    if (city) {
      query.city_slug = city;
    }

    if (property_type) {
      query.cat2_slug = property_type;
    }

    const result = await Property.find(query).limit(parseInt(limit));
    res.json(result);
  } catch (error) {
    console.error("Error fetching properties:", error);
    res.status(500).json({ error: "خطا در دریافت لیست املاک" });
  }
});

// Get all unique cities
router.get("/cities", async (req, res) => {
  try {
    const cities = await Property.distinct("city_slug");

    // Map of city slugs to Persian names
    const cityNames = {
      tehran: "تهران",
      mashhad: "مشهد",
      isfahan: "اصفهان",
      karaj: "کرج",
      tabriz: "تبریز",
      shiraz: "شیراز",
      ahvaz: "اهواز",
      qom: "قم",
      kermanshah: "کرمانشاه",
      urmia: "ارومیه",
      rasht: "رشت",
      zahedan: "زاهدان",
      hamadan: "همدان",
      kerman: "کرمان",
      yazd: "یزد",
      ardabil: "اردبیل",
      "bandar-abbas": "بندرعباس",
      arak: "اراک",
      eslamshahr: "اسلامشهر",
      zanjan: "زنجان",
      sanandaj: "سنندج",
      qazvin: "قزوین",
      khorramabad: "خرم‌آباد",
      gorgan: "گرگان",
      sari: "ساری",
      sabzevar: "سبزوار",
      bojnord: "بجنورد",
      birjand: "بیرجند",
      ilam: "ایلام",
      shahrood: "شاهرود",
      semnan: "سمنان",
      yasuj: "یاسوج",
      bushehr: "بوشهر",
      dezful: "دزفول",
      abadan: "آبادان",
      kish: "کیش",
      qeshm: "قشم",
    };

    const formattedCities = cities
      .map((city) => ({
        slug: city,
        name: cityNames[city] || city, // If no Persian name found, use the slug
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "fa")); // Sort by Persian names

    res.json(formattedCities);
  } catch (error) {
    console.error("Error fetching cities:", error);
    res.status(500).json({ error: "خطا در دریافت لیست شهرها" });
  }
});

module.exports = router;
