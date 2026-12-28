import React, { createContext, useContext, useState } from 'react';
import { getDB } from '../database/db';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // دالة تسجيل الدخول
  const login = async (username, pass) => {
    try {
      const db = await getDB();
      const result = await db.getAllAsync(
        'SELECT * FROM users WHERE username = ? AND password = ?',
        [username, pass]
      );

      if (result.length > 0) {
        setUser(result[0]); 
        return { success: true };
      } else {
        return { success: false, message: 'اسم المستخدم أو كلمة المرور غير صحيحة' }; 
      }
    } catch (error) {
      console.error(error);
      return { success: false, message: 'حدث خطأ أثناء تسجيل الدخول' };
    }
  };

  // دالة تسجيل الخروج
  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}