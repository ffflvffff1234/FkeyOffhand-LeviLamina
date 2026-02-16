add_rules("mode.debug", "mode.release")

-- 添加 levimc 仓库（关键！）
add_repositories("levimc-repo https://github.com/LiteLDev/xmake-repo.git")

-- 声明依赖
add_requires("levilamina")

target("FKeyListener")
    set_kind("shared")
    set_languages("c++20")
    
    -- 源文件
    add_files("src/**.cpp")
    add_includedirs("src")
    
    -- 使用依赖
    add_packages("levilamina")
    
    -- 系统库
    if is_plat("windows") then
        add_syslinks("winmm", "gdi32", "user32")
    end