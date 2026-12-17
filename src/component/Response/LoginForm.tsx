import React from "react";
import { Button, Input, Checkbox, Form } from "@heroui/react";
import { FiMail, FiLock } from "react-icons/fi";
import { PasswordInput } from "../FormComponent/Input";
import { LoginData } from "../../types/PublicFormAccess.types";
import { SessionState } from "../../redux/user.store";
import { onLoginFuncType } from "./AuthContainer";
import { ApiError } from "../../hooks/APIHook/ApiHook";

interface LoginFormProps {
  loginData: LoginData;
  isLoading: boolean;
  user?: SessionState;
  error?: ApiError;
  onLoginChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: onLoginFuncType;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  loginData,
  isLoading,
  user,
  onSubmit,
  onLoginChange,
  error,
}) => {
  return (
    <div className="space-y-6">
      <Form onSubmit={onSubmit as never} className="space-y-5 w-full">
        {error ? (
          <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300 shadow-sm">
            <p className="font-semibold">Login failed</p>
            <p className="mt-1 leading-relaxed">
              {error.response?.data?.message ?? "Error Occured"}
            </p>
          </div>
        ) : null}

        <div className="space-y-1 w-full">
          <Input
            name="email"
            type="email"
            autoComplete="email"
            label="Email"
            placeholder="Email"
            fullWidth
            value={loginData.email}
            onChange={onLoginChange}
            radius="lg"
            size="lg"
            className="w-full"
            startContent={<FiMail className="w-4 h-4 text-gray-400" />}
            isRequired
          />
        </div>

        <div className="space-y-1 w-full">
          <PasswordInput
            name="password"
            autoComplete="current-password"
            fullWidth
            label="Password"
            placeholder="Enter your password"
            value={loginData.password}
            onChange={onLoginChange}
            radius="lg"
            size="lg"
            className="w-full"
            isRequired
          />
        </div>

        <div className="flex items-center justify-between py-2">
          <Checkbox
            name="rememberMe"
            isSelected={loginData.rememberMe}
            onValueChange={(val) =>
              onLoginChange({
                target: { name: "rememberMe", value: val as never } as never,
              } as never)
            }
            size="sm"
            radius="md"
            classNames={{
              base: "data-[selected=true]:bg-blue-500",
              wrapper: "border-gray-300 dark:border-gray-600",
            }}
          >
            <span className="text-sm text-gray-600 dark:text-gray-400">Remember me</span>
          </Checkbox>
        </div>

        <div className="space-y-3">
          <Button
            type="submit"
            color="primary"
            size="lg"
            radius="lg"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
            isLoading={isLoading}
            startContent={<FiLock className="w-4 h-4" />}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>

          {user && user?.isAuthenticated && user.user && (
            <Button
              type="button"
              onPress={() => onSubmit(undefined, { existed: "1" })}
              color="secondary"
              size="lg"
              radius="lg"
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
            >
              {`Continue as ${user?.user?.email}`}
            </Button>
          )}
        </div>
      </Form>
    </div>
  );
};
