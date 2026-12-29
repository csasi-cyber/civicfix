
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "firebase/auth";
import { auth } from "./firebase";

export default function CitizenAuth({ onSuccess, onBack }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }

      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      maxWidth: "430px",
      margin: "55px auto",
      padding: "30px",
      background: "white",
      borderRadius: "15px",
      boxShadow: "0 4px 20px #00000012"
    }}>
      <h1 style={{ textAlign: "center", color: "#087f68" }}>
        {isRegister ? "Create Citizen Account" : "Citizen Login"}
      </h1>

      <p style={{ textAlign: "center", color: "#64748b" }}>
        {isRegister
          ? "Register to report and track public issues."
          : "Login to access your CivicFix dashboard."}
      </p>

      <form onSubmit={handleSubmit}>
        <label>Email Address</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          style={inputStyle}
        />

        <label>Password</label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          style={inputStyle}
        />

        {error && (
          <p style={{ color: "red", fontSize: "14px" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading
            ? "Please wait..."
            : isRegister
              ? "Create Account"
              : "Login"}
        </button>
      </form>

      <p style={{ textAlign: "center", marginTop: "18px" }}>
        {isRegister
          ? "Already have an account?"
          : "Don't have an account?"}

        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister);
            setError("");
          }}
          style={{
            border: "none",
            background: "none",
            color: "#087f68",
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
          {isRegister ? " Login" : " Register"}
        </button>
      </p>

      <button
        type="button"
        onClick={onBack}
        style={{
          ...buttonStyle,
          background: "#64748b"
        }}
      >
        Back to Home
      </button>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: "12px",
  margin: "8px 0 18px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  boxSizing: "border-box"
};

const buttonStyle = {
  width: "100%",
  padding: "12px",
  border: "none",
  borderRadius: "7px",
  background: "#087f68",
  color: "white",
  cursor: "pointer",
  fontWeight: "bold",
  marginTop: "8px"
};
