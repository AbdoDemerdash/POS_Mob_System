import { useRef } from 'react';
import { Animated } from 'react-native';

export default function useThemeAnimation() {
    const fadeAnim = useRef(new Animated.Value(1)).current;

    const handleThemeChange = (callback) => {
        Animated.timing(fadeAnim, {
            toValue: 0.3,
            duration: 150,
            useNativeDriver: true,
        }).start(() => {
            callback();

            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
            }).start();
        });
    };

    return {
        fadeAnim,
        handleThemeChange,
    };
}