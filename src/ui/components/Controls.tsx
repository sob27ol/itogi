import { LinearGradient } from 'expo-linear-gradient';
import { Pressable,Text,View } from 'react-native';
import { Icon } from '../Icons';
import { s } from './styles';
export function Button({ title, onPress, secondary = false, disabled = false, icon }: {
    title: string;
    onPress: () => void;
    secondary?: boolean;
    disabled?: boolean;
    icon?: boolean;
}) {
    return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={({ pressed }) => [s.buttonOuter, disabled
      && { opacity: 0.4 }, pressed && { opacity: 0.8 }]}>
    {secondary ? <View style={s.buttonSecondary}>
        <Text style={s.buttonSecondaryText}>{title}</Text>
        </View> :
            <LinearGradient colors={['#FF8A3D', '#FFC94D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.button}>
        {icon && <Icon name="mic" size={22} color="#2A1600"/>}<Text style={s.buttonText}>{title}</Text>
      </LinearGradient>}
  </Pressable>;
}
export function SmallButton({ title, onPress }: {
    title: string;
    onPress: () => void;
}) {
    return <Pressable accessibilityRole="button" onPress={onPress} style={s.smallButton}>
        <Text style={s.link}>{title}</Text>
        </Pressable>;
}
export function Heading({ title, close }: {
    title: string;
    close: () => void;
}) {
    return <View style={s.heading}>
        <Pressable accessibilityLabel="Закрыть" onPress={close} style={s.iconButton}>
        <Icon name="close" size={22} color="#F4F1FF"/>
        </Pressable>
        <Text style={s.headingText}>{title}</Text>
        <View style={s.iconButton}/>
        </View>;
}
