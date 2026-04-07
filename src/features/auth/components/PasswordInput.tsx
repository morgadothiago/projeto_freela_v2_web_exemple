'use client';

import { useState, useEffect } from 'react';
import { Eye, EyeOff, Check, X } from 'lucide-react';

interface PasswordStrengthProps {
  password: string;
}

interface Requirement {
  label: string;
  valid: boolean;
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const [requirements, setRequirements] = useState<Requirement[]>([
    { label: '8 caracteres', valid: false },
    { label: 'Maiúscula', valid: false },
    { label: 'Minúscula', valid: false },
    { label: 'Número', valid: false },
    { label: 'Especial', valid: false },
  ]);

  const [strength, setStrength] = useState(0); // 0-4

  useEffect(() => {
    const checks = [
      { label: '8 caracteres', valid: password.length >= 8 },
      { label: 'Maiúscula', valid: /[A-Z]/.test(password) },
      { label: 'Minúscula', valid: /[a-z]/.test(password) },
      { label: 'Número', valid: /[0-9]/.test(password) },
      { label: 'Especial', valid: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
    ];

    setRequirements(checks);
    
    // Calcular força (0-4)
    const validCount = checks.filter(c => c.valid).length;
    if (validCount <= 1) setStrength(1);
    else if (validCount === 2) setStrength(2);
    else if (validCount === 3) setStrength(3);
    else setStrength(4);
  }, [password]);

  const strengthLabels = ['Fraca', 'Fraca', 'Média', 'Forte', 'Forte'];
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-orange-500', 'bg-green-500', 'bg-green-500'];
  const strengthTextColors = ['text-red-500', 'text-orange-500', 'text-orange-500', 'text-green-500', 'text-green-500'];

  return (
    <div className="mt-2">
      {/* Barra de força */}
      <div className="flex gap-1.5 mb-2">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              segment <= strength ? strengthColors[strength] : 'bg-gray-200'
            }`}
          />
        ))}
      </div>

      {/* Classificação */}
      {password && (
        <p className={`text-xs font-medium mb-3 ${strengthTextColors[strength]}`}>
          {strengthLabels[strength]}
        </p>
      )}

      {/* Requisitos em 2 colunas */}
      {password && (
        <div className="bg-gray-50 rounded-lg p-3 grid grid-cols-2 gap-2">
          {requirements.map((req, index) => (
            <div 
              key={index} 
              className={`flex items-center gap-2 text-xs ${
                req.valid ? 'text-green-600' : 'text-gray-400'
              }`}
            >
              {req.valid ? (
                <Check size={14} className="text-green-500 flex-shrink-0" />
              ) : (
                <div className="w-3.5 h-3.5 rounded-full border border-gray-300 flex-shrink-0" />
              )}
              <span>{req.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
}

export function PasswordInput({ value, onChange, placeholder, error }: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div>
      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
          <EyeOff size={20} className={error ? 'text-red-400' : ''} />
        </div>
        <input
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className={`w-full pl-12 pr-12 py-3 border rounded-xl outline-none transition-colors bg-gray-50 ${
            error 
              ? 'border-red-300 focus:ring-2 focus:ring-red-200 focus:border-red-400' 
              : isFocused 
                ? 'border-orange-400 focus:ring-2 focus:ring-orange-200 focus:border-orange-500' 
                : 'border-gray-200 focus:ring-2 focus:ring-orange-200 focus:border-orange-500'
          }`}
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
        >
          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      
      <PasswordStrength password={value} />
      
      {error && (
        <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
          {error}
        </p>
      )}
    </div>
  );
}