<script lang="ts">
    import * as Card from "$lib/components/ui/card/index";
    import * as Alert from "$lib/components/ui/alert/index"
    import { Button } from "$lib/components/ui/button/index";
    import { Input } from "$lib/components/ui/input/index";
    import { Label } from "$lib/components/ui/label/index";
    import { goto } from "$app/navigation";
    import { authHelpers } from "$lib/stores/auth";

    let email = $state<string>("");
    let password = $state<string>("");
    let isSubmitting = $state<boolean>(false);
    let errorMessage = $state<string>("");
    let showPassword = $state<boolean>(false);

    function validateForm(): boolean {
        errorMessage = "";
 
        if (!email.trim()) {
            errorMessage = "Email is required";
            return false;
        }
 
        if (!email.includes("@")) {
            errorMessage = "Please enter a valid email address";
            return false;
        }
 
        if (!password) {
            errorMessage = "Password is required";
            return false;
        }
 
        if (password.length < 6) {
            errorMessage = "Password must be at least 6 characters";
            return false;
        }
 
        return true;
    }

    async function handleLogin(event: SubmitEvent): Promise<void> {
        event.preventDefault();
 
        if (!validateForm()) {
            return;
        }
 
        isSubmitting = true;
        errorMessage = "";
 
        try {
            const result = await authHelpers.login(email, password);
 
            if (result.success) {
                email = "";
                password = "";
                
                await goto("/");
            } else {
                errorMessage = result.error || "Login failed. Please try again.";
            }
        } catch (error) {
            errorMessage =
                error instanceof Error ? error.message : "An unexpected error occurred";
            console.error("Login error:", error);
        } finally {
            isSubmitting = false;
        }
    }
 
    function handleForgotPassword() {
        errorMessage = "Password reset is not yet implemented";
    }
</script>

<div class="min-h-screen w-full flex items-center justify-center p-4 bg-gray-50">
    <Card.Root class="w-full max-w-md border border-gray-200 shadow-sm">
        <Card.Header class="space-y-2 border-b border-gray-200">
            <div class="flex items-center justify-center mb-2">
                <div class="w-10 h-10 rounded bg-blue-600 flex items-center justify-center">
                    <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path
                            fill-rule="evenodd"
                            d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                            clip-rule="evenodd"
                        ></path>
                    </svg>
                </div>
            </div>
            <Card.Title class="text-2xl text-center font-bold text-gray-900">
                Welcome Back
            </Card.Title>
            <Card.Description class="text-center text-gray-600">
                Sign in to your account
            </Card.Description>
        </Card.Header>
 
        <Card.Content class="pt-6">
            <form onsubmit={handleLogin} class="space-y-4">
                <div class="space-y-2">
                    <Label for="email" class="text-sm font-semibold text-gray-700">
                        Email Address
                    </Label>
                    <Input
                        id="email"
                        type="email"
                        bind:value={email}
                        placeholder="your.email@example.com"
                        disabled={isSubmitting}
                        class="border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500"
                        required
                    />
                </div>
 
                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <Label for="password" class="text-sm font-semibold text-gray-700">
                            Password
                        </Label>
                        <button
                            type="button"
                            onclick={() => (showPassword = !showPassword)}
                            class="text-xs text-blue-600 hover:text-blue-700"
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                    <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        bind:value={password}
                        placeholder="••••••••"
                        disabled={isSubmitting}
                        class="border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500"
                        required
                    />
                </div>
 
                {#if errorMessage}
                    <Alert.Root variant="destructive" class="border-red-300 bg-red-50">
                        <Alert.Title class="text-red-800">Authentication Error</Alert.Title>
                        <Alert.Description class="text-red-700">
                            {errorMessage}
                        </Alert.Description>
                    </Alert.Root>
                {/if}
 
                <div class="flex justify-end">
                    <button
                        type="button"
                        onclick={handleForgotPassword}
                        class="text-xs text-gray-600 hover:text-blue-600"
                    >
                        Forgot password?
                    </button>
                </div>
 
                <Button
                    type="submit"
                    disabled={isSubmitting}
                    class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {#if isSubmitting}
                        <svg
                            class="animate-spin -ml-1 mr-3 h-4 w-4 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                class="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                stroke-width="4"
                            ></circle>
                            <path
                                class="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                        </svg>
                        Signing in...
                    {:else}
                        Sign In
                    {/if}
                </Button>
            </form>
        </Card.Content>
 
        <Card.Footer class="border-t border-gray-200 pt-4">
            <p class="text-sm text-gray-600 text-center w-full">
                Don't have an account?{" "}
                <a href="/register" class="text-blue-600 hover:text-blue-700 font-semibold">
                    Create one
                </a>
            </p>
        </Card.Footer>
    </Card.Root>
</div>
 
