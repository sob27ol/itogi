// Регистрация обработчиков происходит до создания корневого компонента.
import './src/native/notify';
import './src/native/background';
import { registerRootComponent } from 'expo';
import App from './App';
registerRootComponent(App);