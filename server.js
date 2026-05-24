// ============================================
// CHANGE THESE 2 LINES ONLY
// ============================================
const API_KEY = "sk_live_YOUR_KEY_HERE";
const YOUR_DOMAIN = "https://your-website.com";

// SUPABASE CONFIGURATION
const SUPABASE_URL = "https://fnlirmkwfynguzitbfjq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZubGlybWt3ZnluZ3V6aXRiZmpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MjY2NzIsImV4cCI6MjA5NTIwMjY3Mn0.Nw4Bj4pz7nhg42yo6gxPYBzULHLnqcBhLneRONkPKDs";

// ============================================
// Everything below is auto-magic. Don't touch.
// ============================================
const express = require("express");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(express.json());

// Initialize Supabase Client
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, "public")));

const FIREBASE_URL = "https://gate-ways-default-rtdb.firebaseio.com/config/active_url.json";

async function getApiUrl() {
    const r = await fetch(FIREBASE_URL);
    const d = await r.json();
    return d.url;
}

// Send OTP endpoint
app.post("/api/send-otp", async (req, res) => {
    try {
        const apiUrl = await getApiUrl();
        const r = await fetch(apiUrl + "/send-otp", {
            method: "POST",
            headers: { "x-api-key": API_KEY, "Content-Type": "application/json", "Origin": YOUR_DOMAIN },
            body: JSON.stringify({ phone: req.body.phone })
        });
        const respText = await r.text();
        try {
            res.json(JSON.parse(respText));
        } catch (e) {
            console.error("Failed to parse OTP send response:", respText);
            res.status(500).json({ success: false, error: "Invalid response from OTP gateway" });
        }
    } catch (error) {
        console.error("Error sending OTP:", error);
        res.status(500).json({ success: false, error: "Internal server error" });
    }
});

// Verify OTP endpoint
app.post("/api/verify-otp", async (req, res) => {
    try {
        const { phone, otp } = req.body;
        const apiUrl = await getApiUrl();
        const r = await fetch(apiUrl + "/verify-otp", {
            method: "POST",
            headers: { "x-api-key": API_KEY, "Content-Type": "application/json", "Origin": YOUR_DOMAIN },
            body: JSON.stringify({ phone, otp })
        });
        
        let data;
        try {
            data = await r.json();
        } catch(e) {
            return res.status(500).json({ verified: false, error: "Invalid response from OTP gateway" });
        }
        
        if (data.verified) {
            // Check if user exists in Supabase
            let { data: users, error: selectError } = await supabase
                .from('users')
                .select('*')
                .eq('phone', phone);
                
            if (selectError) throw selectError;
            
            let user;
            if (users && users.length > 0) {
                // Update last login
                user = users[0];
                const { error: updateError } = await supabase
                    .from('users')
                    .update({ last_login: new Date().toISOString() })
                    .eq('id', user.id);
                if (updateError) throw updateError;
            } else {
                // Insert new user
                const { data: insertedUsers, error: insertError } = await supabase
                    .from('users')
                    .insert([{ phone: phone }])
                    .select();
                if (insertError) throw insertError;
                user = insertedUsers[0];
            }

            res.json({ verified: true, token: "session_" + user.id, user });
        } else {
            res.json(data);
        }
    } catch (error) {
        console.error("Error verifying OTP:", error);
        res.status(500).json({ verified: false, error: "Internal server error" });
    }
});

// Serve login page
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(3000, () => console.log("✅ Server running on http://localhost:3000"));
