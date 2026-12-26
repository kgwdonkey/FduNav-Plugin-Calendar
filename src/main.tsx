import {createRoot} from 'react-dom/client'
import {connect, type WidgetState} from '../vendor/plugin-sdk'
import {DesktopCalendar} from './DesktopCalendar'
import {createCalendarAPI} from './api'
import './ui/styles/base.css'

// 本插件不提供独立页面：唯一入口是插件市场/插件管理里的「打开日历」，
// 显示、隐藏、锁定、置顶与外观全部在桌面日历窗口内完成。
void connect().then(ctx => {
    const root = createRoot(document.getElementById('root')!)
    if (!ctx.ui.surface.startsWith('widget.')) {
        root.render(<main className="calendar-plugin-hint">
            <h2>桌面日历</h2>
            <p>请在 FduNav 的「设置 → 插件」中点击「打开日历」。</p>
        </main>)
        return
    }
    document.documentElement.classList.add('desktop-calendar-root')
    const api = createCalendarAPI(ctx)
    root.render(<DesktopCalendar api={api}/>)
    let draggable = false
    const regions = () => {
        if (!draggable) return
        void ctx.window.setDragRegions([{
            x: 52, y: 0, width: Math.max(1, window.innerWidth - 220), height: 46
        }]).then(result => {
            if (!result.ok) console.warn(result.error)
        })
    }
    const update = (state: WidgetState) => {
        if (state.id !== 'calendar' || state.pluginId !== ctx.plugin.id) return
        draggable = !state.locked && state.visible
        regions()
    }
    const unsubscribe = ctx.events.on('host:widgets.changed', update)
    if (ctx.ui.state.widget) update(ctx.ui.state.widget)
    const offView = ctx.events.on('host:view.changed', state => {
        if (state.widget) update(state.widget)
    })
    window.addEventListener('resize', regions)
    window.addEventListener('pagehide', () => {
        unsubscribe()
        offView()
        window.removeEventListener('resize', regions)
        root.unmount()
    }, {once: true})
})
