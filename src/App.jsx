
import { useEffect, useState } from "react";
import "./App.css";
import LocationMap from "./LocationMap";
import CitizenAuth from "./CitizenAuth";
import { auth } from "./firebase";
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "CivicFix@123";
const STORAGE_KEY = "civicfixComplaints";
const TARGET_TIME = 48 * 60 * 60 * 1000;

const categories = [
  "Road Damage",
  "Drainage Issues",
  "Streetlights",
  "Garbage Problems",
  "Traffic Signals",
  "Other Issues",
];

const buttonStyle = {
  padding: "12px 22px",
  border: "none",
  borderRadius: "10px",
  background: "linear-gradient(135deg, #2563eb, #7c3aed)",
  color: "white",
  cursor: "pointer",
  fontWeight: "600",
  margin: "5px",
  boxShadow: "0 4px 12px #4338ca30",
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  marginTop: "7px",
  marginBottom: "15px",
  border: "1px solid #d1d5db",
  borderRadius: "9px",
  fontSize: "15px",
  boxSizing: "border-box",
};

const cardStyle = {
  background: "white",
  padding: "24px",
  borderRadius: "16px",
  boxShadow: "0 5px 22px rgba(55, 48, 163, 0.09)",
  marginBottom: "20px",
};

function loadComplaints() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function formatTime(milliseconds) {
  if (milliseconds === null || milliseconds === undefined) {
    return "Timer unavailable";
  }

  if (milliseconds <= 0) return "Time expired";

  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;

  return `${days}d ${remainingHours}h ${minutes}m ${seconds}s`;
}

function getRemainingTime(createdAt) {
  if (!createdAt) return null;

  return TARGET_TIME - (Date.now() - new Date(createdAt).getTime());
}

function App() {
  const [complaints, setComplaints] = useState(loadComplaints);
  const [page, setPage] = useState("home");

  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [photo, setPhoto] = useState("");
  const [coordinates, setCoordinates] = useState(null);

  const [trackingId, setTrackingId] = useState("");
  const [trackedComplaint, setTrackedComplaint] = useState(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);

  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");

  const [message, setMessage] = useState("");
  const [, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
  }, [complaints]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  function goTo(nextPage) {
    setMessage("");
    setPage(nextPage);
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      alert("Please select an image smaller than 3 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setPhoto(reader.result);
    };

    reader.readAsDataURL(file);
  }

  function submitComplaint(event) {
    event.preventDefault();
    if (!auth.currentUser) {
  alert("Please login as a citizen before reporting an issue.");
  goTo("citizenLogin");
  return;
}

    if (!category || !description.trim() || !location.trim() || !photo) {
      alert("Please complete all fields and upload a photo.");
      return;
    }

    const now = new Date();

    const newComplaint = {
      id: "CF" + Date.now().toString().slice(-8),
      userId: auth.currentUser.uid,
      category,
      description,
      location,
      photo,
      coordinates,
      status: "Pending",
      createdAt: now.toISOString(),
      date: now.toLocaleString(),
      feedback: null,
    };

    const updated = [newComplaint, ...complaints];

    setComplaints(updated);

    setCategory("");
    setDescription("");
    setLocation("");
    setPhoto("");
    setCoordinates(null);

    setTrackingId(newComplaint.id);
    setTrackedComplaint(newComplaint);
    setMessage("Your complaint has been submitted successfully!");

    setPage("track");
  }

  function trackComplaint(event) {
    event.preventDefault();

    const found = complaints.find(
      (complaint) =>
        complaint.id.toLowerCase() === trackingId.trim().toLowerCase()
    );

    if (found) {
      setTrackedComplaint(found);
      setMessage("");
    } else {
      setTrackedComplaint(null);
      setMessage("Complaint ID not found. Please check your ID.");
    }
  }

  function adminLogin(event) {
    event.preventDefault();

    if (
      username === ADMIN_USERNAME &&
      password === ADMIN_PASSWORD
    ) {
      setAdminLoggedIn(true);
      setUsername("");
      setPassword("");
      setMessage("");
      setPage("dashboard");
    } else {
      setMessage("Invalid username or password.");
    }
  }

  function updateStatus(id, newStatus) {
    const updated = complaints.map((complaint) =>
      complaint.id === id
        ? { ...complaint, status: newStatus }
        : complaint
    );

    setComplaints(updated);

    if (trackedComplaint?.id === id) {
      setTrackedComplaint({
        ...trackedComplaint,
        status: newStatus,
      });
    }
  }
function verifyWork(approved) {
  if (!trackedComplaint) return;

  if (!auth.currentUser) {
    alert("Please login to verify this work.");
    goTo("citizenLogin");
    return;
  }

  if (trackedComplaint.userId !== auth.currentUser.uid) {
    alert("Only the citizen who reported this issue can verify it.");
    return;
  }

  if (
    trackedComplaint.status !==
    "Work Completed - Awaiting Citizen Approval"
  ) {
    alert("This complaint is not waiting for approval.");
    return;
  }

  const newStatus = approved
    ? "Verified Completed"
    : "Rework Required";

  const updatedComplaint = {
    ...trackedComplaint,
    status: newStatus,
    citizenVerification: {
      approved,
      verifiedAt: new Date().toISOString()
    }
  };

  const updated = complaints.map((complaint) =>
    complaint.id === trackedComplaint.id
      ? updatedComplaint
      : complaint
  );

  setComplaints(updated);
  setTrackedComplaint(updatedComplaint);

  setMessage(
    approved
      ? "Thank you! You confirmed that the work is completed."
      : "Your rejection has been recorded. Government must rework the issue."
  );
}


  function submitFeedback(event) {
    event.preventDefault();

    if (!trackedComplaint) return;

    if (trackedComplaint.feedback) {
      alert("Feedback has already been submitted.");
      return;
    }

    const feedback = {
      rating,
      comment: feedbackComment.trim(),
      submittedAt: new Date().toISOString(),
      date: new Date().toLocaleString(),
    };

    const updated = complaints.map((complaint) =>
      complaint.id === trackedComplaint.id
        ? { ...complaint, feedback }
        : complaint
    );

    setComplaints(updated);

    setTrackedComplaint({
      ...trackedComplaint,
      feedback,
    });

    setFeedbackComment("");
    setMessage("Thank you! Your feedback has been submitted.");
  }

  function statusColor(status) {
  if (status === "Verified Completed") {
    return "#059669";
  }

  if (status === "Work Completed - Awaiting Citizen Approval") {
    return "#2563eb";
  }

  if (status === "Rework Required") {
    return "#dc2626";
  }

  if (status === "In Progress") {
    return "#d97706";
  }

  return "#64748b";
}

  function openMap(complaint) {
    if (
      complaint.coordinates?.lat != null &&
      complaint.coordinates?.lng != null
    ) {
      window.open(
        `https://www.openstreetmap.org/?mlat=${complaint.coordinates.lat}&mlon=${complaint.coordinates.lng}#map=17/${complaint.coordinates.lat}/${complaint.coordinates.lng}`,
        "_blank"
      );
    } else {
      window.open(
        `https://www.openstreetmap.org/search?query=${encodeURIComponent(
          complaint.location
        )}`,
        "_blank"
      );
    }
  }

  const pendingCount = complaints.filter(
    (c) => c.status === "Pending"
  ).length;

  const progressCount = complaints.filter(
    (c) => c.status === "In Progress"
  ).length;

  const resolvedCount = complaints.filter(
    (c) => c.status === "Resolved"
  ).length;

  const feedbackList = complaints.filter((c) => c.feedback);

  const averageRating = feedbackList.length
    ? (
        feedbackList.reduce(
          (total, c) => total + c.feedback.rating,
          0
        ) / feedbackList.length
      ).toFixed(1)
    : "0.0";

  const howItWorks = [
    {
      icon: "📸",
      title: "Report an Issue",
      description: "Upload a photo and describe the problem.",
      page: "report",
      color: "#2563eb",
      background: "#dbeafe",
    },
    {
      icon: "📍",
      title: "Share Location",
      description: "Select the location of the issue.",
      page: "report",
      color: "#059669",
      background: "#d1fae5",
    },
    {
      icon: "⏱️",
      title: "Track Progress",
      description: "Check the complaint status and timer.",
      page: "track",
      color: "#d97706",
      background: "#fef3c7",
    },
    {
      icon: "⭐",
      title: "Give Feedback",
      description: "Rate the service after resolution.",
      page: "track",
      color: "#9333ea",
      background: "#f3e8ff",
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg,#eef2ff,#faf5ff,#ecfeff)",
        color: "#24304f",
        fontFamily: "Poppins, Arial, sans-serif",
      }}
    >
      {/* NAVIGATION */}
      <header
        style={{
          background: "white",
          padding: "18px 5%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          boxShadow: "0 3px 15px #4338ca15",
          borderBottom: "3px solid #c4b5fd",
        }}
      >
        <h2
          onClick={() => goTo("home")}
          style={{
            margin: 0,
            cursor: "pointer",
            fontSize: "27px",
            fontWeight: "800",
            background: "linear-gradient(90deg,#2563eb,#9333ea)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          🏙️ CivicFix
        </h2>

        <nav style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
          <button style={buttonStyle} onClick={() => goTo("home")}>
            Home
          </button>
<button
  style={{
    ...buttonStyle,
    background: "#087f68"
  }}
  onClick={() => goTo("citizenLogin")}
>
  Citizen Login
</button>
          <button style={buttonStyle} onClick={() => goTo("report")}>
            Report a Problem
          </button>

          <button style={buttonStyle} onClick={() => goTo("track")}>
            Track Complaint
          </button>

          <button
            style={buttonStyle}
            onClick={() =>
              adminLoggedIn ? goTo("dashboard") : goTo("admin")
            }
          >
            Admin Dashboard
          </button>
        </nav>
      </header>

      <main
        style={{
          maxWidth: "1150px",
          margin: "auto",
          padding: "35px 18px",
          minHeight: "70vh",
        }}
      >
        {/* CITIZEN LOGIN PAGE */}
{page === "citizenLogin" && (
  <CitizenAuth
    onSuccess={() => {
      setMessage("");
      setPage("citizenDashboard");
    }}
    onBack={() => goTo("home")}
  />
)}
        {/* HOME PAGE */}
        {page === "home" && (
          <>
            <section
              style={{
                ...cardStyle,
                textAlign: "center",
                padding: "65px 20px",
                background: "linear-gradient(120deg,#dbeafe,#ede9fe,#cffafe)",
              }}
            >
              <h1
                style={{
                  fontSize: "clamp(32px,5vw,52px)",
                  color: "#312e81",
                }}
              >
                Building a Better City Together
              </h1>

              <h2 style={{ color: "#6d28d9" }}>
                Report Problems. Improve Your City.
              </h2>

              <p
                style={{
                  maxWidth: "700px",
                  margin: "20px auto",
                  lineHeight: "1.8",
                  color: "#475569",
                  fontSize: "17px",
                }}
              >
                See a pothole, broken streetlight, drainage issue or
                garbage problem? Report it with a photo and location.
                Help your community become cleaner and safer.
              </p>

              <button
                style={{ ...buttonStyle, padding: "15px 30px" }}
                onClick={() => goTo("report")}
              >
                📸 Report a Problem
              </button>

              <button
                style={{
                  ...buttonStyle,
                  background: "linear-gradient(135deg,#059669,#0d9488)",
                  padding: "15px 30px",
                }}
                onClick={() => goTo("track")}
              >
                🔎 Track Complaint
              </button>
            </section>

            {/* CLICKABLE HOW CIVICFIX WORKS */}
            <h2
              style={{
                textAlign: "center",
                color: "#4338ca",
                marginTop: "45px",
                marginBottom: "25px",
              }}
            >
              How CivicFix Works
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
                gap: "20px",
              }}
            >
              {howItWorks.map((item) => (
                <div
                  key={item.title}
                  role="button"
                  tabIndex={0}
                  onClick={() => goTo(item.page)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      goTo(item.page);
                    }
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-8px)";
                    e.currentTarget.style.boxShadow = "0 12px 30px #4338ca30";
                    e.currentTarget.style.borderColor = item.color;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow =
                      "0 5px 22px rgba(55,48,163,0.09)";
                    e.currentTarget.style.borderColor = "#ddd6fe";
                  }}
                  style={{
                    background: "white",
                    padding: "28px 20px",
                    borderRadius: "18px",
                    textAlign: "center",
                    cursor: "pointer",
                    border: "2px solid #ddd6fe",
                    boxShadow: "0 5px 22px rgba(55,48,163,0.09)",
                    transition: "all 0.25s ease",
                    outlineOffset: "4px",
                  }}
                >
                  <div
                    style={{
                      width: "75px",
                      height: "75px",
                      borderRadius: "50%",
                      background: item.background,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "38px",
                      margin: "0 auto 15px",
                    }}
                  >
                    {item.icon}
                  </div>

                  <h3 style={{ color: item.color }}>
                    {item.title}
                  </h3>

                  <p style={{ color: "#64748b" }}>
                    {item.description}
                  </p>

                  <span
                    style={{
                      color: item.color,
                      fontWeight: "bold",
                    }}
                  >
                    Click Here →
                  </span>
                </div>
              ))}
            </div>

            <section
              style={{
                ...cardStyle,
                textAlign: "center",
                marginTop: "35px",
                background: "linear-gradient(120deg,#ede9fe,#dbeafe)",
              }}
            >
              <h2 style={{ color: "#4338ca" }}>
                Together, Let's Make Our City Better!
              </h2>
              <p>Every report can make a difference.</p>
            </section>
          </>
        )}

{/* CITIZEN DASHBOARD */}
{page === "citizenDashboard" && (
  <section>
    <div style={{
      ...cardStyle,
      borderLeft: "5px solid #087f68"
    }}>
      <h1 style={{ color: "#087f68" }}>
        Welcome to Your Citizen Dashboard! 🏙️
      </h1>
      <p>
        Report public issues and track their progress here.
      </p>

      <button
        style={{
          ...buttonStyle,
          background: "#087f68"
        }}
        onClick={() => goTo("report")}
      >
        📸 Report a New Problem
      </button>

      <button
        style={{
          ...buttonStyle,
          background: "#2563eb"
        }}
        onClick={() => goTo("track")}
      >
        🔎 Track a Complaint
      </button>

      <button
        style={{
          ...buttonStyle,
          background: "#dc2626"
        }}
        onClick={async () => {
          const { signOut } = await import("firebase/auth");
          const { auth } = await import("./firebase");
          await signOut(auth);
          goTo("home");
        }}
      >
        Logout
      </button>
    </div>

    <h2 style={{ color: "#087f68" }}>
      Complaint Overview
    </h2>

    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
      gap: "15px"
    }}>
      {[
        ["Total Complaints", complaints.length, "#2563eb"],
        ["Pending", pendingCount, "#dc2626"],
        ["In Progress", progressCount, "#d97706"],
        ["Resolved", resolvedCount, "#059669"]
      ].map(([title, value, color]) => (
        <div
          key={title}
          style={{
            ...cardStyle,
            textAlign: "center",
            borderTop: `5px solid ${color}`
          }}
        >
          <h3 style={{ color }}>{title}</h3>
          <h1 style={{ color, fontSize: "35px" }}>
            {value}
          </h1>
        </div>
      ))}
    </div>

    <section style={cardStyle}>
      <h2 style={{ color: "#087f68" }}>
        Quick Actions
      </h2>

      <button
        style={buttonStyle}
        onClick={() => goTo("report")}
      >
        Submit Complaint
      </button>

      <button
        style={buttonStyle}
        onClick={() => goTo("track")}
      >
        View Complaint Status
      </button>
    </section>
  </section>
)}

        {/* REPORT PAGE */}
        {page === "report" && (
          <section style={cardStyle}>
            <h1 style={{ color: "#4338ca" }}>
              📢 Report a Public Issue
            </h1>

            <p>Help improve your city by reporting a problem.</p>

            <form onSubmit={submitComplaint}>
              <label><strong>Issue Category *</strong></label>

              <select
                required
                style={inputStyle}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Select issue category</option>
                {categories.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>

              <label><strong>Problem Description *</strong></label>

              <textarea
                required
                style={{ ...inputStyle, minHeight: "110px" }}
                placeholder="Describe the public issue..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <label><strong>Location *</strong></label>

              <input
                required
                style={inputStyle}
                placeholder="Enter street, area or landmark"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />

              <label><strong>Upload Photo *</strong></label>

              <input
                required={!photo}
                type="file"
                accept="image/*"
                style={inputStyle}
                onChange={handlePhoto}
              />

              {photo && (
                <div style={{ marginBottom: "15px" }}>
                  <img
                    src={photo}
                    alt="Complaint preview"
                    style={{ width: "200px", maxWidth: "100%" }}
                  />

                  <br />

                  <button
                    type="button"
                    style={{ ...buttonStyle, background: "#dc2626" }}
                    onClick={() => setPhoto("")}
                  >
                    Remove Photo
                  </button>
                </div>
              )}

              <label><strong>Select Location on Map</strong></label>

              <p style={{ color: "#64748b" }}>
                Select your issue location on the map.
              </p>

              <div style={{ marginBottom: "20px" }}>
                <LocationMap
                  onLocationSelect={(selectedLocation) => {
                    setCoordinates(selectedLocation);

                    if (
                      selectedLocation?.lat != null &&
                      selectedLocation?.lng != null
                    ) {
                      setLocation(
                        `${selectedLocation.lat}, ${selectedLocation.lng}`
                      );
                    }
                  }}
                />
              </div>

              {coordinates && (
                <p style={{ color: "#059669" }}>
                  Selected coordinates: {coordinates.lat},{" "}
                  {coordinates.lng}
                </p>
              )}

              <button type="submit" style={buttonStyle}>
                Submit Complaint
              </button>
            </form>
          </section>
        )}

        {/* TRACK PAGE */}
        {page === "track" && (
          <section style={cardStyle}>
            <h1 style={{ color: "#4338ca" }}>
              🔎 Track Your Complaint
            </h1>

            <form onSubmit={trackComplaint}>
              <label><strong>Enter Complaint ID</strong></label>

              <input
                style={inputStyle}
                placeholder="Example: CF12345678"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                required
              />

              <button type="submit" style={buttonStyle}>
                Track Complaint
              </button>
            </form>

            {message && (
              <p style={{ color: "#dc2626", fontWeight: "bold" }}>
                {message}
              </p>
            )}

            {trackedComplaint && (
              <div
                style={{
                  ...cardStyle,
                  border: "2px solid #c4b5fd",
                  marginTop: "25px",
                }}
              >
                <h2 style={{ color: "#4338ca" }}>Complaint Details</h2>

                <p><strong>Complaint ID:</strong> {trackedComplaint.id}</p>
                <p><strong>Category:</strong> {trackedComplaint.category}</p>
                <p><strong>Description:</strong> {trackedComplaint.description}</p>
                <p><strong>Location:</strong> {trackedComplaint.location}</p>
                <p><strong>Submitted:</strong> {trackedComplaint.date}</p>

                <p>
                  <strong>Status:</strong>{" "}
                  <span
                    style={{
                      color: statusColor(trackedComplaint.status),
                      fontWeight: "bold",
                    }}
                  >
                    {trackedComplaint.status}

{/* CITIZEN WORK VERIFICATION */}
{trackedComplaint.status ===
  "Work Completed - Awaiting Citizen Approval" &&
  auth.currentUser?.uid === trackedComplaint.userId && (
    <div style={{
      background: "#ecfdf5",
      border: "2px solid #059669",
      padding: "20px",
      borderRadius: "12px",
      marginTop: "20px"
    }}>
      <h3 style={{ color: "#047857" }}>
        Government says the work is completed!
      </h3>

      <p>
        Please check the actual location and confirm
        whether the problem has been fixed.
      </p>

      <button
        style={{
          ...buttonStyle,
          background: "#059669"
        }}
        onClick={() => verifyWork(true)}
      >
        ✓ Approve Work
      </button>

      <button
        style={{
          ...buttonStyle,
          background: "#dc2626"
        }}
        onClick={() => {
          if (window.confirm(
            "Is the issue still unresolved? Reject the completed work?"
          )) {
            verifyWork(false);
          }
        }}
      >
        ✕ Reject Work
      </button>
    </div>
  )}

{trackedComplaint.status === "Verified Completed" && (
  <p style={{ color: "#059669", fontWeight: "bold" }}>
    ✓ Citizen approved: Work successfully completed.
  </p>
)}

{trackedComplaint.status === "Rework Required" && (
  <p style={{ color: "#dc2626", fontWeight: "bold" }}>
    ✕ Citizen rejected: Government must rework this issue.
  </p>
)}

                  </span>
                </p>

                <p>
                  <strong>48-Hour Target Timer:</strong>{" "}
                  <span style={{ color: "#059669", fontWeight: "bold" }}>
                    {formatTime(getRemainingTime(trackedComplaint.createdAt))}
                  </span>
                </p>

                {trackedComplaint.photo && (
                  <img
                    src={trackedComplaint.photo}
                    alt="Reported issue"
                    style={{ width: "250px", maxWidth: "100%" }}
                  />
                )}

                <br />

                <button
                  style={buttonStyle}
                  onClick={() => openMap(trackedComplaint)}
                >
                  📍 View Location on Map
                </button>

                {/* CITIZEN FEEDBACK */}
                {trackedComplaint.status === "Resolved" && (
                  <div
                    style={{
                      background: "#f5f3ff",
                      padding: "20px",
                      borderRadius: "12px",
                      marginTop: "25px",
                    }}
                  >
                    <h3 style={{ color: "#6d28d9" }}>
                      ⭐ Citizen Feedback
                    </h3>

                    {trackedComplaint.feedback ? (
                      <>
                        <p style={{ color: "#059669", fontWeight: "bold" }}>
                          Thank you! You have already submitted feedback.
                        </p>

                        <p>
                          <strong>Your Rating:</strong>{" "}
                          {"⭐".repeat(trackedComplaint.feedback.rating)}
                        </p>

                        <p>
                          <strong>Your Comment:</strong>{" "}
                          {trackedComplaint.feedback.comment || "No comment"}
                        </p>

                        <p>
                          <strong>Submitted:</strong>{" "}
                          {trackedComplaint.feedback.date}
                        </p>
                      </>
                    ) : (
                      <form onSubmit={submitFeedback}>
                        <p>How satisfied are you with the resolution?</p>

                        <div style={{ display: "flex", gap: "8px", marginBottom: "15px" }}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              type="button"
                              key={star}
                              onClick={() => setRating(star)}
                              style={{
                                border: "none",
                                background: "transparent",
                                fontSize: "30px",
                                cursor: "pointer",
                                opacity: star <= rating ? 1 : 0.3,
                              }}
                            >
                              ⭐
                            </button>
                          ))}
                        </div>

                        <label><strong>Your Comment (Optional)</strong></label>

                        <textarea
                          style={{ ...inputStyle, minHeight: "90px" }}
                          placeholder="Write your feedback..."
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                        />

                        <button type="submit" style={buttonStyle}>
                          Submit Feedback
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ADMIN LOGIN */}
        {page === "admin" && (
          <section
            style={{
              ...cardStyle,
              maxWidth: "480px",
              margin: "35px auto",
            }}
          >
            <h1 style={{ color: "#4338ca", textAlign: "center" }}>
              🔐 Admin Login
            </h1>

            <p style={{ textAlign: "center" }}>
              Login to manage citizen complaints.
            </p>

            <form onSubmit={adminLogin}>
              <label><strong>Username</strong></label>

              <input
                style={inputStyle}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
              />

              <label><strong>Password</strong></label>

              <input
                style={inputStyle}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />

              <label style={{ display: "block", marginBottom: "15px" }}>
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                />{" "}
                Show Password
              </label>

              {message && (
                <p style={{ color: "#dc2626", fontWeight: "bold" }}>
                  {message}
                </p>
              )}

              <button type="submit" style={{ ...buttonStyle, width: "100%" }}>
                Login
              </button>
            </form>

            <p style={{ fontSize: "13px", color: "#64748b" }}>
              Demo username: admin
              <br />
              Demo password: CivicFix@123
            </p>
          </section>
        )}

        {/* ADMIN DASHBOARD */}
        {page === "dashboard" && (
          <>
            {!adminLoggedIn ? (
              <section style={cardStyle}>
                <h2>Please log in to access the Admin Dashboard.</h2>

                <button style={buttonStyle} onClick={() => goTo("admin")}>
                  Go to Admin Login
                </button>
              </section>
            ) : (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <h1 style={{ color: "#4338ca" }}>
                    📊 Admin Dashboard
                  </h1>

                  <button
                    style={{ ...buttonStyle, background: "#dc2626" }}
                    onClick={() => {
                      setAdminLoggedIn(false);
                      goTo("home");
                    }}
                  >
                    Logout
                  </button>
                </div>

                {/* DASHBOARD STATISTICS */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
                    gap: "15px",
                  }}
                >
                  {[
                    ["Total Complaints", complaints.length, "#4338ca"],
                    ["Pending", pendingCount, "#dc2626"],
                    ["In Progress", progressCount, "#d97706"],
                    ["Resolved", resolvedCount, "#059669"],
                    ["Total Feedback", feedbackList.length, "#7c3aed"],
                    ["Average Rating", `⭐ ${averageRating}`, "#2563eb"],
                  ].map(([title, value, color]) => (
                    <div
                      key={title}
                      style={{
                        ...cardStyle,
                        textAlign: "center",
                        borderTop: `5px solid ${color}`,
                      }}
                    >
                      <h3 style={{ color }}>{title}</h3>
                      <h1 style={{ fontSize: "32px", color }}>{value}</h1>
                    </div>
                  ))}
                </div>

                {/* ALL COMPLAINTS */}
                <section style={cardStyle}>
                  <h2 style={{ color: "#4338ca" }}>
                    All Citizen Complaints
                  </h2>

                  {complaints.length === 0 ? (
                    <p>No complaints have been submitted yet.</p>
                  ) : (
                    complaints.map((complaint) => (
                      <div
                        key={complaint.id}
                        style={{
                          border: "1px solid #ddd6fe",
                          padding: "18px",
                          borderRadius: "12px",
                          marginBottom: "18px",
                          background: "#fafaff",
                        }}
                      >
                        <h3 style={{ color: "#6d28d9" }}>
                          {complaint.category}
                        </h3>

                        <p><strong>ID:</strong> {complaint.id}</p>
                        <p><strong>Description:</strong> {complaint.description}</p>
                        <p><strong>Location:</strong> {complaint.location}</p>
                        <p><strong>Submitted:</strong> {complaint.date}</p>

                        <p>
                          <strong>Status:</strong>{" "}
                          <span style={{ color: statusColor(complaint.status), fontWeight: "bold" }}>
                            {complaint.status}
                          </span>
                        </p>

                        <p>
                          <strong>48-Hour Timer:</strong>{" "}
                          {formatTime(getRemainingTime(complaint.createdAt))}
                        </p>

                        {complaint.photo && (
                          <img
                            src={complaint.photo}
                            alt="Complaint"
                            style={{ width: "180px", maxWidth: "100%" }}
                          />
                        )}

                        <div style={{ marginTop: "12px" }}>
                          <label><strong>Update Complaint Status:</strong></label>

                          <select
                            style={inputStyle}
                            value={complaint.status}
                            onChange={(e) => updateStatus(complaint.id, e.target.value)}
                          >
                            <option value="Pending">Pending</option>

<option value="In Progress">In Progress</option>

<option value="Work Completed - Awaiting Citizen Approval">
  Work Completed - Awaiting Citizen Approval
  <option value="Verified Completed" disabled>
  ✓ Verified Completed (Citizen Approved)
</option>
</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </div>

                        <button
                          style={buttonStyle}
                          onClick={() => openMap(complaint)}
                        >
                          📍 View Location
                        </button>

                        {complaint.feedback && (
                          <div
                            style={{
                              background: "#ede9fe",
                              padding: "14px",
                              borderRadius: "10px",
                              marginTop: "15px",
                            }}
                          >
                            <h4 style={{ color: "#6d28d9" }}>
                              ⭐ Citizen Feedback
                            </h4>

                            <p>
                              <strong>Rating:</strong>{" "}
                              {"⭐".repeat(complaint.feedback.rating)}
                            </p>

                            <p>
                              <strong>Comment:</strong>{" "}
                              {complaint.feedback.comment || "No comment"}
                            </p>

                            <p>
                              <strong>Date:</strong> {complaint.feedback.date}
                            </p>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </section>

                {/* FEEDBACK HISTORY */}
                <section style={cardStyle}>
                  <h2 style={{ color: "#4338ca" }}>
                    ⭐ Citizen Feedback History
                  </h2>

                  {feedbackList.length === 0 ? (
                    <p>No feedback received yet.</p>
                  ) : (
                    feedbackList.map((complaint) => (
                      <div
                        key={complaint.id}
                        style={{
                          padding: "15px",
                          borderBottom: "1px solid #ddd6fe",
                        }}
                      >
                        <strong>Complaint ID:</strong> {complaint.id}

                        <p>
                          <strong>Rating:</strong>{" "}
                          {"⭐".repeat(complaint.feedback.rating)}
                        </p>

                        <p>
                          <strong>Comment:</strong>{" "}
                          {complaint.feedback.comment || "No comment"}
                        </p>

                        <p>
                          <strong>Date:</strong> {complaint.feedback.date}
                        </p>
                      </div>
                    ))
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer
        style={{
          background: "linear-gradient(100deg,#172554,#4338ca,#7e22ce)",
          color: "white",
          padding: "28px 15px",
          textAlign: "center",
          marginTop: "30px",
        }}
      >
        <h2 style={{ color: "white" }}>🏙️ CivicFix</h2>
        <p>Building a Better City Together</p>
        <p>Report Problems. Improve Your City.</p>
        <p style={{ fontSize: "13px" }}>
          © 2026 CivicFix. All Rights Reserved.
        </p>
      </footer>
    </div>
  );
}

export default App;
