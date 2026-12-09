import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/auth-context";
import { Link } from "expo-router";
import { useState } from "react";
import { Button, Text, TextInput, View } from "react-native";

export default function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await signIn(email, password);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === "invalid_credentials") {
          setErrorMessage(e.message);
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
        title="Sign in"
        disabled={isSubmitting}
        onPress={handleSubmit}
      ></Button>
      <Link href="/register">Create an account</Link>
    </>
  );
}
