const express = require('express');
const { google } = require('googleapis');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Google Sheets setup
const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const sheets = google.sheets({
  version: 'v4',
  auth: process.env.GOOGLE_API_KEY
});

// Validate visitor
app.get('/api/visitor/:uid', async (req, res) => {
  try {
    const uid = req.params.uid;

    if (!uid) {
      return res.status(400).json({ success: false, data: "No UID provided" });
    }

    // Get all rows from Google Sheet
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: 'Sheet1'
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, data: "No data found" });
    }

    // Find visitor with matching UID (skip header)
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === uid) {
        const visitor = {
          uid: rows[i][0],
          name: rows[i][1],
          email: rows[i][2],
          purpose: rows[i][3],
          host: rows[i][4],
          date: rows[i][5],
          time: rows[i][6],
          pax: rows[i][7],
          status: rows[i][8]
        };

        // Validate date is today
        const visitDate = new Date(visitor.date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        visitDate.setHours(0, 0, 0, 0);

        if (today.getTime() !== visitDate.getTime()) {
          return res.status(403).json({ success: false, data: "Pass not valid for today" });
        }

        // Validate status
        if (visitor.status !== "Approved") {
          return res.status(403).json({ success: false, data: "Pass not approved" });
        }

        return res.json({ success: true, data: visitor });
      }
    }

    return res.status(404).json({ success: false, data: "Visitor not found" });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, data: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});