import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from './tokens';
export function Button({label,onPress,secondary=false,disabled=false}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.button, secondary&&styles.secondary, disabled&&styles.disabled, pressed&&styles.pressed]}><Text style={[styles.label,secondary&&styles.secondaryLabel]}>{label}</Text></Pressable>;
}
const styles=StyleSheet.create({button:{minHeight:50,padding:14,alignItems:'center',justifyContent:'center',borderRadius:14,backgroundColor:colors.action},label:{color:'#FFF',fontWeight:'700',fontSize:16},secondary:{backgroundColor:colors.card,borderWidth:1,borderColor:colors.border},secondaryLabel:{color:colors.ink},disabled:{opacity:.45},pressed:{opacity:.8}});
