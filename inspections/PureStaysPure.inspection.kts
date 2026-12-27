import com.intellij.psi.*
import org.intellij.lang.annotations.Language

// Two rules of this project that no inspection of the IDE can know. The IDE applies them while one types.

@Language("HTML")
val description = """
    <html><body>
    <p>A file whose first lines call it <b>pure</b> is played by the page, by the bots and by the recorder of films, and must do the same for all of them.
    So it touches neither the page nor a clock nor chance.</p>
    <p>What some browsers forbid or lose has one door: <code>localStorage</code> is opened in <code>shelf.js</code>, files are fetched in <code>screen.js</code>.
    Behind it we know what to do when the browser says no.</p>
    </body></html>
""".trimIndent()

val page = setOf("document", "window", "localStorage", "fetch", "performance", "Date", "navigator", "location", "addEventListener", "requestAnimationFrame", "setTimeout", "setInterval", "Image", "AudioContext")
val doors = mapOf("localStorage" to "shelf.js", "fetch" to "screen.js")

fun owner(word: PsiElement) = if (word.prevSibling?.text == ".") word.prevSibling?.prevSibling?.text else null

val pureStaysPure = localInspection { psiFile, inspection ->
    if (psiFile.name.endsWith(".js")) {
        val pure = Regex("\\bPure\\b|no page").containsMatchIn(psiFile.text.lineSequence().take(3).joinToString("\n"))
        for (word in psiFile.descendants()) {
            if (word.firstChild != null || word.text.firstOrNull()?.isLetter() != true || word.parents(withSelf = true).any { it is PsiComment }) continue
            val chance = word.text == "random" && owner(word) == "Math"
            if (pure && (chance || word.text in page && owner(word) == null)) inspection.registerProblem(word, "This file calls itself pure, but '${word.text}' belongs to the page, a clock or chance")
            else if (word.text in doors && owner(word) == null && psiFile.name != doors[word.text]) inspection.registerProblem(word, "'${word.text}' has one door in this project: ${doors[word.text]}")
        }
    }
}

listOf(
    InspectionKts(id = "PureStaysPure", localTool = pureStaysPure, name = "Pure files stay pure, and what a browser may refuse has one door", htmlDescription = description, level = HighlightDisplayLevel.WARNING),
)
