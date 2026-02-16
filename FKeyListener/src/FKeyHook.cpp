#include "FKeyHook.h"
#include <ll/api/io/Logger.h>
#include <ll/api/io/LoggerRegistry.h>

std::unique_ptr<FKeyHook> FKeyHook::instance = nullptr;

FKeyHook::FKeyHook() : m_keyboardHook(nullptr), m_hookInstalled(false) {}

FKeyHook::~FKeyHook() {
    uninstallHook();
}

FKeyHook& FKeyHook::getInstance() {
    if (!instance) {
        instance = std::unique_ptr<FKeyHook>(new FKeyHook());
    }
    return *instance;
}

LRESULT CALLBACK FKeyHook::KeyboardProc(int nCode, WPARAM wParam, LPARAM lParam) {
    if (nCode >= 0) {
        if (wParam == WM_KEYDOWN || wParam == WM_SYSKEYDOWN) {
            KBDLLHOOKSTRUCT* pKeyStruct = (KBDLLHOOKSTRUCT*)lParam;
            if (pKeyStruct->vkCode == 0x70) { // VK_F
                getInstance().handleFKeyPress();
            }
        }
    }
    return CallNextHookEx(nullptr, nCode, wParam, lParam);
}

void FKeyHook::handleFKeyPress() {
    std::lock_guard<std::mutex> lock(m_mutex);
    
    for (auto& [pluginName, callback] : m_callbacks) {
        try {
            callback();
        } catch (const std::exception& e) {
            auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
            logger->error("插件 {} 的回调执行失败: {}", pluginName, e.what());
        }
    }
}

bool FKeyHook::installHook() {
    if (m_hookInstalled) return true;
    
    HINSTANCE hInst = GetModuleHandle(nullptr);
    m_keyboardHook = SetWindowsHookEx(
        WH_KEYBOARD_LL,
        KeyboardProc,
        hInst,
        0
    );
    
    if (m_keyboardHook) {
        m_hookInstalled = true;
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        logger->info("F键监听钩子安装成功");
        
        MSG msg;
        while (PeekMessage(&msg, nullptr, 0, 0, PM_REMOVE)) {
            TranslateMessage(&msg);
            DispatchMessage(&msg);
        }
        return true;
    } else {
        DWORD error = GetLastError();
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        logger->error("F键监听钩子安装失败，错误码: {}", error);
        return false;
    }
}

bool FKeyHook::uninstallHook() {
    if (!m_hookInstalled) return true;
    
    if (m_keyboardHook) {
        UnhookWindowsHookEx(m_keyboardHook);
        m_keyboardHook = nullptr;
    }
    
    m_hookInstalled = false;
    auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
    logger->info("F键监听钩子已卸载");
    return true;
}

void FKeyHook::registerCallback(const std::string& pluginName, std::function<void()> callback) {
    std::lock_guard<std::mutex> lock(m_mutex);
    
    if (!m_hookInstalled) {
        installHook();
    }
    
    m_callbacks[pluginName] = callback;
    auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
    logger->info("插件 {} 已注册F键回调", pluginName);
}

void FKeyHook::unregisterCallback(const std::string& pluginName) {
    std::lock_guard<std::mutex> lock(m_mutex);
    
    auto it = m_callbacks.find(pluginName);
    if (it != m_callbacks.end()) {
        m_callbacks.erase(it);
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        logger->info("插件 {} 已注销F键回调", pluginName);
    }
    
    if (m_callbacks.empty()) {
        uninstallHook();
    }
}