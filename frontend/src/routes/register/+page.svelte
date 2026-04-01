<script lang="ts">
    import * as Card from "$lib/components/ui/card/index";
    import * as Alert from "$lib/components/ui/alert/index";
    import { Button } from "$lib/components/ui/button/index";
    import { Input } from "$lib/components/ui/input/index";
    import { Label } from "$lib/components/ui/label/index";
    import { goto } from "$app/navigation";
    import { authHelpers } from "$lib/stores/auth";

    let name = $state<string>("");
    let email = $state<string>("");
    let password = $state<string>("");
    let passwordConfirm = $state<string>("");
    let isSubmitting = $state<boolean>(false);
    let errorMessage = $state<string>("");
    let showPassword = $state<boolean>(false);
    let showConfirmPassword = $state<boolean>(false);

    function validateForm(): boolean {
        errorMessage = "";

        if (!name.trim()) {
            errorMessage = "Full name is required";
            return false;
        }

        if (name.trim().length < 2) {
            errorMessage = "Name must be at least 2 characters";
            return false;
        }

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

        if (password !== passwordConfirm) {
            errorMessage = "Passwords do not match";
            return false;
        }

        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumber = /[0-9]/.test(password);

        if (!(hasUpperCase && hasLowerCase && hasNumber)) {
            console.warn(
                "Password could be stronger with uppercase, lowercase, and numbers"
            );
        }

        return true;
    }

    async function handleRegister(event: SubmitEvent): Promise<void> {
        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        isSubmitting = true;
        errorMessage = "";

        try {
            const result = await authHelpers.register(
                name,
                email,
                password,
                passwordConfirm
            );

            if (result.success) {
                name = "";
                email = "";
                password = "";
                passwordConfirm = "";

                await goto("/");
            } else {
                errorMessage = result.error || "Registration failed. Please try again.";
            }
        } catch (error) {
            errorMessage =
                error instanceof Error ? error.message : "An unexpected error occurred";
            console.error("Registration error:", error);
        } finally {
            isSubmitting = false;
        }
    }
</script>

<div class="min-h-screen w-full flex items-center justify-center p-4 bg-gray-50">
    <Card.Root class="w-full max-w-md border border-gray-200 shadow-sm">
        <Card.Header class="space-y-2 border-b border-gray-200">
            <div class="flex items-center justify-center mb-2">
                <div class="w-10 h-10 rounded bg-blue-600 flex items-center justify-center">
                    <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path
                            d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"
                        ></path>
                        <path
                            d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z"
                        ></path>
                    </svg>
                </div>
            </div>
            <Card.Title class="text-2xl text-center font-bold text-gray-900">
                Get Started
            </Card.Title>
            <Card.Description class="text-center text-gray-600">
                Create your account to begin managing tasks
            </Card.Description>
        </Card.Header>

        <Card.Content class="pt-6">
            <form onsubmit={handleRegister} class="space-y-4">
                <div class="space-y-2">
                    <Label for="name" class="text-sm font-semibold text-gray-700">
                        Full Name
                    </Label>
                    <Input
                        id="name"
                        type="text"
                        bind:value={name}
                        placeholder="John Doe"
                        disabled={isSubmitting}
                        class="border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500"
                        required
                    />
                </div>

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
                            class="text-xs text-blue-600 hover:text-blue-700 transition-colors"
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
                    <p class="text-xs text-gray-500">
                        At least 6 characters. Mix of uppercase, lowercase, and numbers recommended.
                    </p>
                </div>

                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <Label for="confirmPassword" class="text-sm font-semibold text-gray-700">
                            Confirm Password
                        </Label>
                        <button
                            type="button"
                            onclick={() => (showConfirmPassword = !showConfirmPassword)}
                            class="text-xs text-blue-600 hover:text-blue-700 transition-colors"
                        >
                            {showConfirmPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                    <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        bind:value={passwordConfirm}
                        placeholder="••••••••"
                        disabled={isSubmitting}
                        class="border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500"
                        required
                    />
                </div>

                {#if errorMessage}
                    <Alert.Root variant="destructive" class="border-red-300 bg-red-50">
                        <Alert.Title class="text-red-800">Registration Error</Alert.Title>
                        <Alert.Description class="text-red-700">
                            {errorMessage}
                        </Alert.Description>
                    </Alert.Root>
                {/if}

                <Button
                    type="submit"
                    disabled={isSubmitting}
                    class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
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
                        Creating account...
                    {:else}
                        Create Account
                    {/if}
                </Button>
            </form>
        </Card.Content>

        <Card.Footer class="border-t border-gray-200 pt-4">
            <p class="text-sm text-gray-600 text-center w-full">
                Already have an account?{" "}
                <a href="/login" class="text-blue-600 hover:text-blue-700 font-semibold transition-colors">
                    Sign in
                </a>
            </p>
        </Card.Footer>
    </Card.Root>
</div>

