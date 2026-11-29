import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { sendPassResetMail } from "../auth.service";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgetPasswordForm = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!emailPattern.test(email.trim())) {
      toast.error("Please enter a valid email");
      return;
    }

    setIsLoading(true);

    try {
      const response = await sendPassResetMail({ email: email.trim() });
      setSubmitted(true);
      toast.success(
        response.data?.message ||
          "If an account exists for that email, a reset link has been sent.",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not process the reset request. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
      <Field>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input
          id="email"
          placeholder="user@gmail.com"
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </Field>

      {submitted && (
        <p className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-800">
          If this email is registered, a reset link is on its way. Check your
          spam folder if it does not arrive within a few minutes.
        </p>
      )}

      <Button type="submit" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader className="animate-spin" size={16} />
            Sending
          </>
        ) : (
          "Send reset link"
        )}
      </Button>

      <Link
        to="/login"
        className="flex w-full justify-center p-3 text-blue-600 hover:underline"
      >
        Back to login
      </Link>

      <div className="flex flex-col items-center gap-2">
        <span>No account?</span>
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate("/signup")}
        >
          Sign up
        </Button>
      </div>
    </form>
  );
};

export default ForgetPasswordForm;
