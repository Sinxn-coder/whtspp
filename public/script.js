// OTP input navigation
const otpInputs = [];
for (let i = 1; i <= 6; i++) {
    const inp = document.getElementById("d" + i);
    otpInputs.push(inp);
    
    inp.addEventListener("input", function() {
        this.value = this.value.replace(/\D/g, "");
        if (this.value && i < 6) document.getElementById("d" + (i + 1)).focus();
    });
    
    inp.addEventListener("keydown", function(e) {
        if (e.key === "Backspace" && !this.value && i > 1) {
            document.getElementById("d" + (i - 1)).focus();
        }
    });
    
    inp.addEventListener("paste", function(e) {
        e.preventDefault();
        const pastedData = (e.clipboardData || window.clipboardData).getData("text");
        const digits = pastedData.replace(/\D/g, "").slice(0, 6);
        for (let j = 0; j < 6; j++) {
            const input = document.getElementById("d" + (j + 1));
            if (input) input.value = digits[j] || "";
        }
        const nextFocus = Math.min(digits.length + 1, 6);
        document.getElementById("d" + nextFocus).focus();
    });
}

function showMessage(text, isError) {
    const msgEl = document.getElementById("msg");
    msgEl.textContent = text;
    msgEl.className = "message " + (isError ? "msg-error" : "msg-success");
}

function clearMessage() {
    document.getElementById("msg").textContent = "";
}

function switchStep(fromId, toId) {
    document.getElementById(fromId).classList.remove("active");
    setTimeout(() => {
        document.getElementById(fromId).classList.add("hidden");
        document.getElementById(toId).classList.remove("hidden");
        // small delay for display block to apply before animating opacity
        setTimeout(() => {
            document.getElementById(toId).classList.add("active");
        }, 10);
    }, 300); // Wait for transition
}

function startVerify() {
    clearMessage();
    let phone = document.getElementById("phone").value.replace(/\D/g, "");
    if (phone.length < 8) {
        showMessage("Please enter a valid phone number", true);
        return;
    }
    
    // Switch UI
    switchStep("step1", "step2");
    
    // Set WhatsApp links
    // As per original code, redirecting to these numbers
    const waText = encodeURIComponent("Hi");
    document.getElementById("waLink").href = `https://wa.me/918891660810?text=${waText}`;
    
    // Auto-open primary number
    window.open(`https://wa.me/918111811810?text=${waText}`, "_blank");
}

async function sendOTP() {
    clearMessage();
    const btn = document.querySelector("#step2 .btn-secondary");
    const originalText = btn.innerHTML;
    btn.innerHTML = `<span>Sending...</span>`;
    btn.disabled = true;

    try {
        let phone = document.getElementById("phone").value.replace(/\D/g, "");
        let r = await fetch("/api/send-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone })
        });
        let d = await r.json();
        
        if (d.success) {
            switchStep("step2", "step3");
            setTimeout(() => document.getElementById("d1").focus(), 400);
        } else {
            showMessage(d.error || "Failed to send OTP", true);
        }
    } catch (e) {
        showMessage("Network error. Try again.", true);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

async function verifyOTP() {
    clearMessage();
    const btn = document.querySelector("#step3 .btn-primary");
    const originalText = btn.innerHTML;
    btn.innerHTML = `<span>Verifying...</span>`;
    btn.disabled = true;

    try {
        let phone = document.getElementById("phone").value.replace(/\D/g, "");
        let otp = "";
        for (let i = 1; i <= 6; i++) {
            otp += document.getElementById("d" + i).value;
        }
        
        if (otp.length < 6) {
            showMessage("Please enter the full 6-digit OTP", true);
            btn.innerHTML = originalText;
            btn.disabled = false;
            return;
        }

        let r = await fetch("/api/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone, otp })
        });
        let d = await r.json();
        
        if (d.verified) {
            showMessage("✅ Login Successful!", false);
            // Simulate redirect
            setTimeout(function() {
                window.location.href = "/dashboard.html";
            }, 1000);
        } else {
            showMessage(d.error || "Invalid OTP", true);
        }
    } catch (e) {
        showMessage("Network error. Try again.", true);
    } finally {
        if(btn.innerHTML === `<span>Verifying...</span>`) {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }
}
