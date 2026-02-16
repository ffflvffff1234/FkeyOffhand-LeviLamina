#pragma once

#ifndef NOMINMAX
#define NOMINMAX
#endif

#include <windows.h>
#include <memory>
#include <functional>
#include <mutex>
#include <unordered_map>
#include <string>

class FKeyHook {
private:
    static std::unique_ptr<FKeyHook> instance;
    std::mutex m_mutex;
    std::unordered_map<std::string, std::function<void()>> m_callbacks;
    HHOOK m_keyboardHook;
    bool m_hookInstalled;
    
    static LRESULT CALLBACK KeyboardProc(int nCode, WPARAM wParam, LPARAM lParam);
    void handleFKeyPress();

public:
    FKeyHook();
    ~FKeyHook();
    
    static FKeyHook& getInstance();
    
    bool installHook();
    bool uninstallHook();
    
    void registerCallback(const std::string& pluginName, std::function<void()> callback);
    void unregisterCallback(const std::string& pluginName);
    
    bool isHookInstalled() const { return m_hookInstalled; }
};