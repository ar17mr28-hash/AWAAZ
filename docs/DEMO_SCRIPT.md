# AWAAZ Hackathon Judge Demo Script (3–4 Minutes)

## Setup Check
Ensure both servers are running (`npm run dev` from `awaaz/`) and open `http://localhost:5173`.

## Step-by-Step Walkthrough

1. **Landing Page (`/`)**
   - Highlight the tagline *"Your Voice. Your Rights. Your City."* and the honest prototype disclosure distinguishing *Drafted by AWAAZ* vs *Submitted to AWAAZ Demo System* vs *Official Government Portal*.
   - Click **EXPLORE DEMO** (or **REPORT A PROBLEM**) to enter as a citizen.

2. **Voice / Multilingual Reporting (`/report`)**
   - **Step 1:** Switch between **English**, **हिन्दी**, and **मराठी**. Select **Marathi** (or English).
   - **Step 2:** Click the large microphone button (if using Chrome/Edge) OR click **Try Marathi Sample** / type:
     `"आमच्या सोसायटीबाहेर पाच दिवसांपासून कचरा साचला आहे. कोणीही उचललेला नाही."`
   - **Step 3:** Enter City: `Pune`, Locality: `Kothrud`, Address: `Gate 2, Paud Road Society`, and click **Confirm Location** (or test **Use Current Location**).
   - **Step 4:** Optionally attach a sample photo.
   - **Step 5:** Click **ANALYZE COMPLAINT**. Point out:
     - Category (`SANITATION`), Priority (`HIGH`), and transparent **Priority Intelligence** explanation.
     - **Smart Duplicate Detection** warning showing existing Kothrud sanitation complaints (`AWZ-2026-000101`) with optional linking.
   - **Step 6–7:** Edit the title if desired, then click **SUBMIT TO AWAAZ DEMO**. Note the generated ID (`AWZ-2026-XXXXXX`) and clear demo-system label.

3. **Citizen Tracking (`/complaints/:id`)**
   - Open the tracking link to show the 5-stage visual progress bar and preserved original Marathi transcript.

4. **Administrator Triage (`/login` -> `/admin`)**
   - Sign out or open `/login` and click **One-Click Login** for **Civic Administrator** (`admin@awaaz.demo` / `Admin@123`).
   - Show the **Command Center** KPIs and **Recurring Issue Clusters** (Kothrud Sanitation, Andheri West Water, Baner Streetlights).
   - Open **All Grievances**, click **Review** on the newly submitted complaint:
     - Assign it to **Municipal Sanitation Department**.
     - Update status to **In Progress** with a comment (`"Loader vehicle dispatched to Paud Road"`).

5. **Citizen Timeline Verification**
   - Log back in as Citizen (or open `/complaints/<id>`) and show the updated **In Progress** status and administrator comment in the live timeline.
