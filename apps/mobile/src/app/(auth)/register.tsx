import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/auth-context";
import { Link } from "expo-router";
import { useState } from "react";
import { Button, Text, TextInput, View } from "react-native";
import { PASSWORD_MIN_LENGTH } from "@carly/domain";

export default function Register() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (isSubmitting) return;
    if (password.length < PASSWORD_MIN_LENGTH) {
      setErrorMessage(
        `Enter a valid email and a password of at least ${PASSWORD_MIN_LENGTH} characters`,
      );
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await register(email, password);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === "email_taken") {
          setErrorMessage(e.message);
        } else if (e.code === "validation_error") {
          setErrorMessage(
            `Enter a valid email and a password of at least ${PASSWORD_MIN_LENGTH} characters`,
          );
        } else if (e.code === "network_error") {
          setErrorMessage("Cannot reach the server");
        } else {
          setErrorMessage("Something went wrong");
        }
      } else {
        setErrorMessage("Something went wrong");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="Email"
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="Password"
      />
      {errorMessage && (
        <View>
          <Text>{errorMessage}</Text>
        </View>
      )}
      <Button
        title="Register"
        disabled={isSubmitting}
        onPress={handleSubmit}
      ></Button>
      <Link href="/sign-in">Already have an account? Sign in</Link>
    </>
  );
}
